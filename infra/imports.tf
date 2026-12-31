# The old per-job stacks created these resources. Terraform adopts them here instead of creating them again.
# TODO: delete this file after the first apply that runs it.

import {
  to = module.generation_jobs["music"].google_artifact_registry_repository.artifact_registry_repo
  id = "projects/${var.project_id}/locations/${var.region}/repositories/music"
}

import {
  to = module.generation_jobs["music"].google_service_account.job_sa
  id = "projects/${var.project_id}/serviceAccounts/music-job@${var.project_id}.iam.gserviceaccount.com"
}

import {
  to = google_project_iam_audit_config.storage
  id = "${var.project_id} storage.googleapis.com"
}

import {
  for_each = toset(var.invoker_members)
  to       = google_project_iam_member.invoker_reads_operations[each.value]
  id       = "${var.project_id} roles/run.viewer ${each.value}"
}
