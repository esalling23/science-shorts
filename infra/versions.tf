terraform {
  required_version = ">= 1.9.0, < 2.0.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 7.0.0, < 8.0.0"
    }
  }

  # The state bucket is created once by hand, outside this configuration (see README.md).
  # A backend block cannot read variables, so the bucket name is set in backend.hcl: terraform init -backend-config=backend.hcl
  backend "gcs" {
    prefix = "science-shorts"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}
