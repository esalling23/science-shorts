variable "project_id" {
  description = "Google Cloud project that runs the generation job."
  type        = string
}

variable "region" {
  description = "Region of the job and the bucket. It must offer Cloud Run L4 GPUs: us-central1, us-east4, europe-west1, europe-west4 or asia-southeast1."
  type        = string
  default     = "us-central1"

  validation {
    condition     = contains(["us-central1", "us-east4", "europe-west1", "europe-west4", "asia-southeast1"], var.region)
    error_message = "Cloud Run offers L4 GPUs only in us-central1, us-east4, europe-west1, europe-west4 and asia-southeast1."
  }
}

variable "name" {
  description = "Prefix for every resource name. The bucket name adds the project id, because bucket names are global."
  type        = string

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,20}$", var.name))
    error_message = "The name must be 3 to 21 characters of lowercase letters, digits and hyphens, and start with a letter."
  }
}

variable "container_name" {
  description = "Name of the container in the job. The pipeline sets RUN_PREFIX on the container with this name."
  type        = string
}

variable "image" {
  description = "Image to run, pinned by digest (…@sha256:…). Leave it null to run the newest image at the image path. The job is created only when an image exists."
  type        = string
  default     = null
}

variable "invoker_members" {
  description = "Identities that may start the job and read and write the jobs bucket, such as \"user:name@example.com\"."
  type        = list(string)
  default     = []
}

variable "max_parallel_tasks" {
  description = "Most tasks that one execution runs at the same time. It must not be higher than the project's L4 quota without zonal redundancy, which starts at 3. The voice job uses the same quota when it runs in the same project and region."
  type        = number
  default     = 3

  validation {
    condition     = var.max_parallel_tasks >= 1 && floor(var.max_parallel_tasks) == var.max_parallel_tasks
    error_message = "max_parallel_tasks must be a whole number of at least 1."
  }
}

variable "memory" {
  description = "Memory of one task. An L4 needs at least 16Gi."
  type        = string
  default     = "16Gi"
}

variable "task_timeout_seconds" {
  description = "Longest time one task attempt may run, including the model load."
  type        = number
  default     = 1800
}

variable "jobs_retention_days" {
  description = "Days after which the manifests and generations in the jobs bucket are deleted."
  type        = number
  default     = 7
}

variable "alert_email" {
  description = "Email address that is told when a job execution fails. Leave it null to create no alert."
  type        = string
  default     = null
}
