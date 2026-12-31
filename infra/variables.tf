variable "project_id" {
  description = "Google Cloud project ID."
  type        = string
}

variable "region" {
  description = "Region of resources. It must offer Cloud Run L4 GPUs for generation jobs."
  type        = string
  default     = "us-central1"

  validation {
    condition     = contains(["us-central1", "us-east4", "europe-west1", "europe-west4", "asia-southeast1"], var.region)
    error_message = "Cloud Run offers L4 GPUs only in us-central1, us-east4, europe-west1, europe-west4 and asia-southeast1."
  }
}

variable "invoker_members" {
  description = "Email identities that can start generation jobs and access jobs buckets, such as \"user:name@example.com\"."
  type        = list(string)
  default     = []
}

variable "generation_jobs" {
  description = "One GPU generation job for each key. The key is the prefix of every resource name of the job."
  type = map(object({
    container_name = string
    # Leave image unset to run the newest image at the job's image path.
    image                = optional(string)
    memory               = optional(string, "16Gi")
    max_parallel_tasks   = optional(number, 3)
    jobs_retention_days  = optional(number, 7)
    task_timeout_seconds = optional(number, 1800)
  }))

  validation {
    condition     = alltrue([for key in keys(var.generation_jobs) : can(regex("^[a-z][a-z0-9-]{2,20}$", key))])
    error_message = "Each job key must be 3 to 21 characters of lowercase letters, digits and hyphens, and start with a letter."
  }

  validation {
    condition = alltrue([
      for job in values(var.generation_jobs) : job.max_parallel_tasks >= 1 && floor(job.max_parallel_tasks) == job.max_parallel_tasks
    ])
    error_message = "max_parallel_tasks must be a whole number of at least 1."
  }
}

variable "alert_email" {
  description = "Email address that is told when a job execution fails. Leave it null to create no alert."
  type        = string
  default     = null
}
