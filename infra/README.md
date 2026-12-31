# Science Shorts infra

This folder defines the GPU generation jobs of the pipeline on Cloud Run. Each key of `generation_jobs` in `jobs.auto.tfvars` is one job (`voice`, `music`). The module `generation_job/` creates the resources of one job: an encryption key, a reference bucket, a generations bucket, an image repository, a service account and the Cloud Run job. The project-wide audit setting and the project-level role of the pipeline are defined once, in `main.tf`.

## Layout

- `containers/voice-gen/`, `containers/music-gen/`: the job images.
- `generation_job/`: the module for one job.
- `jobs.auto.tfvars`: the jobs. This file is in git.
- `terraform.tfvars`: the project, region and identities. This file is not in git. Copy `terraform.tfvars.example`.

## Images

The image of a job is `<region>-docker.pkg.dev/<project>/<job>/<job>`. Terraform deploys the newest image at that path. Set `image` on a job in `jobs.auto.tfvars` to pin one digest instead.

The job is created only when an image exists at that path. The first apply therefore creates the repository and the buckets but not the job.

## First apply

The state bucket is created once by hand. The bucket name is not in git:

```
terraform init -backend-config="bucket=<state bucket>"
terraform plan
terraform apply
```

Terraform runs `gcloud` to find the newest images, so `gcloud` must be logged in.

## Deploys

On every push to `main`, the CI workflow builds each job's image when its container folder changed. The image tag is `src-<git tree hash of the folder>`. The workflow then runs `terraform plan` in this folder and applies it only when the plan has changes.

The workflow needs these GitHub settings: the variables `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_DEPLOY_SERVICE_ACCOUNT`, `TF_STATE_BUCKET` and optionally `TF_ALERT_EMAIL`, and the secret `TF_INVOKER_MEMBERS`.

A new job needs an entry in `jobs.auto.tfvars` and an entry in the `jobs` list of `.github/workflows/ci.yml`.
