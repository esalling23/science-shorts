output "image_repository" {
  description = "Artifact Registry repository of the job's container image."
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.artifact_registry_repo.repository_id}"
}

output "image_path" {
  description = "Path to push the job's image to. Terraform deploys the newest image at this path unless image is set."
  value       = local.image_path
}

output "reference_bucket" {
  description = "Holds reference material for generation jobs."
  value       = google_storage_bucket.reference.name
}

output "generations_bucket" {
  description = "The value of the service's `bucket` field in the video config."
  value       = google_storage_bucket.generations.name
}

output "job_name" {
  description = "The value of the service's `job` field in the video config."
  value       = local.image == "" ? null : google_cloud_run_v2_job.generation[0].name
}

output "job_service_account" {
  description = "The only identity that can read the reference bucket."
  value       = google_service_account.job_sa.email
}

output "image" {
  description = "The image that the job runs, or null when the repository has no image yet."
  value       = local.image == "" ? null : local.image
}
