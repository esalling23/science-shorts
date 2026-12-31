output "generation_jobs" {
  description = "The buckets, image path and job name of each generation job. The pipeline's video config uses generations_bucket and job_name."
  value = {
    for key, job in module.generation_jobs : key => {
      image_repository    = job.image_repository
      image_path          = job.image_path
      image               = job.image
      job_name            = job.job_name
      job_service_account = job.job_service_account
      reference_bucket    = job.reference_bucket
      generations_bucket  = job.generations_bucket
    }
  }
}
