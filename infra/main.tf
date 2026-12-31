module "generation_jobs" {
  source   = "./generation_job"
  for_each = var.generation_jobs

  name                 = each.key
  container_name       = each.value.container_name
  image                = each.value.image
  memory               = each.value.memory
  max_parallel_tasks   = each.value.max_parallel_tasks
  jobs_retention_days  = each.value.jobs_retention_days
  task_timeout_seconds = each.value.task_timeout_seconds

  project_id      = var.project_id
  region          = var.region
  invoker_members = var.invoker_members
  alert_email     = var.alert_email
}

# The settings below apply to the whole project, so they are defined once here and not in each job.

# This resource replaces any other audit setting for Cloud Storage in the project.
resource "google_project_iam_audit_config" "storage" {
  project = var.project_id
  service = "storage.googleapis.com"

  audit_log_config {
    log_type = "DATA_READ"
  }
  audit_log_config {
    log_type = "DATA_WRITE"
  }
}

# Reading the long-running operation of an execution needs a project-level permission.
resource "google_project_iam_member" "invoker_reads_operations" {
  for_each = toset(var.invoker_members)

  project = var.project_id
  role    = "roles/run.viewer"
  member  = each.value
}
