
# Finds the newest image in the job's repository, unless var.image is set.
# A missing repository (before the first apply) gives an empty result, and the job is then not created. Any other gcloud error stops the plan, so that a failed lookup never deletes the job.
data "external" "latest_image" {
  count = var.image == null ? 1 : 0

  program = [
    "bash", "-c",
    <<-EOT
      IMAGE_PATH="${local.image_path}"
      ERRORS=$(mktemp)
      trap 'rm -f "$ERRORS"' EXIT
      if ! IMAGE=$(gcloud artifacts docker images list "$IMAGE_PATH" --quiet \
          --sort-by=~UPDATE_TIME --limit=1 \
          --format='value(format("{0}@{1}",package,version))' 2>"$ERRORS"); then
        if grep -q 'NOT_FOUND' "$ERRORS"; then
          IMAGE=""
        else
          echo "Could not list the images in $IMAGE_PATH:" >&2
          cat "$ERRORS" >&2
          exit 1
        fi
      fi
      printf '{"image": "%s"}' "$IMAGE"
    EOT
  ]
}

locals {
  reference_mount   = "/mnt/reference"
  generations_mount = "/mnt/generations"

  # The image has the same name as the job, so CI can find the path from the job name alone.
  image_path = "${var.region}-docker.pkg.dev/${var.project_id}/${var.name}/${var.name}"
  image = var.image != null ? var.image : one(data.external.latest_image[*].result.image)

  services = toset([
    "artifactregistry.googleapis.com",
    "cloudkms.googleapis.com",
    "iam.googleapis.com",
    "monitoring.googleapis.com",
    "run.googleapis.com",
    "storage.googleapis.com",
  ])

}

resource "google_project_service" "this" {
  for_each = local.services

  service = each.value
  # Turning an API off on destroy could break other resources in the project.
  disable_on_destroy = false
}

# ---------------------------------------------------------------------------
# Encryption key for GCS objects
# ---------------------------------------------------------------------------

resource "google_kms_key_ring" "key_ring" {
  name     = var.name
  location = var.region

  depends_on = [google_project_service.this]
}

resource "google_kms_crypto_key" "storage" {
  name            = "${var.name}-storage"
  key_ring        = google_kms_key_ring.key_ring.id
  rotation_period = "7776000s" # 90 days

  lifecycle {
    prevent_destroy = true
  }
}

data "google_storage_project_service_account" "gcs" {
  project = var.project_id

  depends_on = [google_project_service.this]
}

resource "google_kms_crypto_key_iam_member" "gcs_uses_key" {
  crypto_key_id = google_kms_crypto_key.storage.id
  role          = "roles/cloudkms.cryptoKeyEncrypterDecrypter"
  member        = "serviceAccount:${data.google_storage_project_service_account.gcs.email_address}"
}

# ---------------------------------------------------------------------------
# Buckets
# ---------------------------------------------------------------------------

# Stores the reference materials for generations. Only the job's service account can read it.
resource "google_storage_bucket" "reference" {
  name                        = "${var.name}-reference-${var.project_id}"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false

  versioning {
    enabled = true
  }

  encryption {
    default_kms_key_name = google_kms_crypto_key.storage.id
  }

  depends_on = [google_kms_crypto_key_iam_member.gcs_uses_key]
}

# Stores the generations from a job.
resource "google_storage_bucket" "generations" {
  name                        = "${var.name}-generations-${var.project_id}"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = true

  lifecycle_rule {
    condition {
      age = var.jobs_retention_days
    }
    action {
      type = "Delete"
    }
  }

  encryption {
    default_kms_key_name = google_kms_crypto_key.storage.id
  }

  depends_on = [google_kms_crypto_key_iam_member.gcs_uses_key]
}

# ---------------------------------------------------------------------------
# Container image repository
# ---------------------------------------------------------------------------

resource "google_artifact_registry_repository" "artifact_registry_repo" {
  repository_id = var.name
  location      = var.region
  format        = "DOCKER"
  description   = "Images for the generation job."

  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"
    most_recent_versions {
      keep_count = 5
    }
  }

  depends_on = [google_project_service.this]
}

# ---------------------------------------------------------------------------
# Identity of the job
# ---------------------------------------------------------------------------

resource "google_service_account" "job_sa" {
  account_id   = "${var.name}-job"
  display_name = "Generation Job: ${var.name}"
  description  = "Runs the generation job. It is the only identity that can read the reference bucket."

  depends_on = [google_project_service.this]
}

resource "google_storage_bucket_iam_member" "job_reads_reference" {
  bucket = google_storage_bucket.reference.name
  role   = "roles/storage.objectViewer"
  member = google_service_account.job_sa.member
}

resource "google_storage_bucket_iam_member" "job_uses_jobs_bucket" {
  bucket = google_storage_bucket.generations.name
  role   = "roles/storage.objectUser"
  member = google_service_account.job_sa.member
}

# ---------------------------------------------------------------------------
# The job
# ---------------------------------------------------------------------------

resource "google_cloud_run_v2_job" "generation" {
  count = local.image == "" ? 0 : 1

  name     = "${var.name}-generation"
  location = var.region
  # All data is stored in GCS so deletion is safe
  deletion_protection = false

  template {
    task_count  = 1
    parallelism = var.max_parallel_tasks

    template {
      service_account       = google_service_account.job_sa.email
      timeout               = "${var.task_timeout_seconds}s"
      max_retries           = 1
      execution_environment = "EXECUTION_ENVIRONMENT_GEN2"

      node_selector {
        accelerator = "nvidia-l4"
      }
      # Jobs support GPUs only without zonal redundancy.
      gpu_zonal_redundancy_disabled = true

      containers {
        # The pipeline sets RUN_PREFIX on the container with this name.
        name  = var.container_name
        image = local.image

        resources {
          # An L4 needs at least 4 CPUs and 16 GiB of memory.
          limits = {
            cpu              = "4"
            memory           = var.memory
            "nvidia.com/gpu" = "1"
          }
        }

        env {
          name  = "REFERENCES_DIR"
          value = local.reference_mount
        }
        env {
          name  = "GENERATIONS_DIR"
          value = local.generations_mount
        }

        volume_mounts {
          name       = "reference"
          mount_path = local.reference_mount
        }
        volume_mounts {
          name       = "generations"
          mount_path = local.generations_mount
        }
      }

      volumes {
        name = "reference"
        gcs {
          bucket    = google_storage_bucket.reference.name
          read_only = true
        }
      }
      volumes {
        name = "generations"
        gcs {
          bucket    = google_storage_bucket.generations.name
          read_only = false
        }
      }
    }
  }

  lifecycle {
    # The API reports the effective launch stage back, which would otherwise show as a change on every plan.
    ignore_changes = [launch_stage]
  }

  depends_on = [
    google_storage_bucket_iam_member.job_reads_reference,
    google_storage_bucket_iam_member.job_uses_jobs_bucket,
  ]
}

# ---------------------------------------------------------------------------
# Access for the pipeline
# ---------------------------------------------------------------------------

# Running an execution with a changed environment needs Cloud Run Developer on the job.
resource "google_cloud_run_v2_job_iam_member" "invoker_runs_job" {
  for_each = local.image == "" ? toset([]) : toset(var.invoker_members)

  name     = google_cloud_run_v2_job.generation[0].name
  location = var.region
  role     = "roles/run.developer"
  member   = each.value
}

resource "google_storage_bucket_iam_member" "invoker_uses_jobs_bucket" {
  for_each = toset(var.invoker_members)

  bucket = google_storage_bucket.generations.name
  role   = "roles/storage.objectUser"
  member = each.value
}

# ---------------------------------------------------------------------------
# Alert on failed executions
# ---------------------------------------------------------------------------

resource "google_monitoring_notification_channel" "email" {
  count = var.alert_email == null ? 0 : 1

  display_name = "${var.name} job failures"
  type         = "email"
  labels = {
    email_address = var.alert_email
  }

  depends_on = [google_project_service.this]
}

resource "google_monitoring_alert_policy" "failed_execution" {
  count = var.alert_email == null || local.image == "" ? 0 : 1

  display_name = "${var.name} job execution failed"
  combiner     = "OR"

  conditions {
    display_name = "A generation job execution failed"
    condition_threshold {
      filter          = "resource.type = \"cloud_run_job\" AND resource.labels.job_name = \"${google_cloud_run_v2_job.generation[0].name}\" AND metric.type = \"run.googleapis.com/job/completed_execution_count\" AND metric.labels.result = \"failed\""
      comparison      = "COMPARISON_GT"
      threshold_value = 0
      duration        = "0s"

      aggregations {
        alignment_period   = "60s"
        per_series_aligner = "ALIGN_SUM"
      }
    }
  }

  notification_channels = [google_monitoring_notification_channel.email[0].id]

  alert_strategy {
    auto_close = "1800s"
  }
}
