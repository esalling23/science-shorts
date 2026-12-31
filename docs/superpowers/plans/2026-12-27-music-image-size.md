# Handoff: make the music job image smaller

You are an implementation agent. Change three files so that the music job's container image is smaller. Every edit is given below as exact text. Make only these edits, check them as the last section says, and report.

## Background (read once)

The music job runs ACE-Step 1.5 on a Cloud Run GPU. Its image is built from `infra/containers/music-gen/Dockerfile`. The image is too large for the GitHub Actions runner that builds it. Three changes make it smaller:

1. **Leave out the unused language model weights (3.76 GB).** `generate.py` never initializes ACE-Step's language model. ACE-Step uses the model only when `llm_handler.llm_initialized` is true (`acestep/inference.py:655` at ACE-Step commit `2e59c9d`). ACE-Step's startup check, `check_main_model_exists`, only tests whether a weights file such as `model.safetensors` exists in the `acestep-5Hz-lm-1.7B` folder (`acestep/model_downloader.py:362-399`). It does not open the file. So the Dockerfile skips that folder when it downloads the weights, and creates an empty placeholder file in its place.
2. **Replace the `nvidia/cuda` base image with `python:3.11-slim-bookworm`.** The PyTorch 2.10 cu128 wheels in ACE-Step's `uv.lock` depend on the `nvidia-*-cu12` pip packages, which contain the CUDA libraries. Cloud Run provides the GPU driver. So the CUDA libraries in the base image are an unused second copy.
3. **Small cleanups.** Fetch only the pinned ACE-Step commit instead of the full git history, and run `uv sync` with `--no-cache` so that uv's download cache is not stored in the image.

Facts you must not change:

- `ACESTEP_COMMIT=2e59c9d00d62c86ddb3d3b779203a20663f001f7` and `MODEL_REVISION=19671f406d603126926c1b7e2adc169acbcade22` stay the same.
- The Hugging Face repository name stays `ACE-Step/Ace-Step1.5`. Hugging Face redirects it to `ACE-Music/Ace-Step1.5`, and `snapshot_download` follows the redirect.
- `build-essential` stays installed. Triton compiles small C helpers when a task starts, so the image needs a C compiler at runtime.
- The entrypoint, the user `composer`, and the paths `/app`, `/app/checkpoints` and `/opt/music/generate.py` stay the same.

## Rules

- Edit only these three files:
  - `/Users/eronsalling/Developer/ESTech/science-shorts/infra/containers/music-gen/Dockerfile`
  - `/Users/eronsalling/Developer/ESTech/science-shorts/infra/containers/music-gen/generate.py`
  - `/Users/eronsalling/Developer/ESTech/science-shorts/infra/music-gpu/README.md`
- Do not edit anything else. The `infra/` folder is in the middle of a restructure (`infra/generation-job/`, `infra/terraform.tfvars`, `.github/workflows/`). Do not "fix" paths in those files, even if they look wrong.
- Do not build the image with `docker build` or `docker buildx build` without `--check`. A real build downloads more than 10 GB.
- Do not push images. Do not run `terraform`, `gcloud` or any GitHub workflow.
- Do not run any git command that changes state: no `git add`, `git commit` or `git checkout`. The repository has no commits yet.
- Do not delete files.
- If an `old_text` below does not match the file exactly, stop and report the mismatch. Do not guess a different edit.

## Edit 1: replace the whole Dockerfile

Replace the full content of `/Users/eronsalling/Developer/ESTech/science-shorts/infra/containers/music-gen/Dockerfile` with exactly this text:

```dockerfile
# Cloud Run GPUs run on x86_64 hosts. Build with --platform=linux/amd64 (see README.md).
# The PyTorch wheels in ACE-Step's lockfile contain their own CUDA libraries, and Cloud Run provides the GPU driver, so the image does not need a CUDA base image.
FROM python:3.11-slim-bookworm

ENV DEBIAN_FRONTEND=noninteractive \
    LANG=C.UTF-8 \
    LC_ALL=C.UTF-8

# Triton compiles small C helpers when a task starts, so the image keeps a C compiler.
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential ffmpeg git libsndfile1 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /bin/uv

# The ACE-Step 1.5 tags do not match the 1.5 code, so the image pins a commit. Only that commit is fetched, without the history.
ARG ACESTEP_COMMIT=2e59c9d00d62c86ddb3d3b779203a20663f001f7
RUN git init --quiet /app \
    && git -C /app fetch --quiet --depth 1 https://github.com/ACE-Step/ACE-Step-1.5.git "${ACESTEP_COMMIT}" \
    && git -C /app checkout --quiet FETCH_HEAD \
    && cd /app \
    && uv sync --frozen --no-dev --no-cache --no-python-downloads --python /usr/local/bin/python3.11

# The weights are public (MIT). They are baked into the image, so a task does not download them on every start.
# The job never initializes the language model, so its weights are left out. ACE-Step only checks that a weights file exists in that folder, so an empty file stops it from downloading the model at start.
# The last check fails the build if a new ACE-Step version stops accepting the empty file.
# ACE-Step replaces the model code in the checkpoint folder when it differs from its own copy, so that is done here, while the folder is writable.
ARG MODEL_REVISION=19671f406d603126926c1b7e2adc169acbcade22
RUN /app/.venv/bin/python -c "from huggingface_hub import snapshot_download; snapshot_download('ACE-Step/Ace-Step1.5', revision='${MODEL_REVISION}', local_dir='/app/checkpoints', ignore_patterns=['acestep-5Hz-lm-1.7B/*'])" \
    && mkdir -p /app/checkpoints/acestep-5Hz-lm-1.7B \
    && touch /app/checkpoints/acestep-5Hz-lm-1.7B/model.safetensors \
    && cd /app \
    && /app/.venv/bin/python -c "from acestep.model_downloader import _sync_model_code_files; _sync_model_code_files('acestep-v15-turbo', '/app/checkpoints')" \
    && /app/.venv/bin/python -c "from acestep.model_downloader import check_main_model_exists; assert check_main_model_exists('/app/checkpoints'), 'ACE-Step does not accept the checkpoint folder'"

ENV ACESTEP_CHECKPOINTS_DIR=/app/checkpoints \
    HF_HUB_OFFLINE=1 \
    TOKENIZERS_PARALLELISM=false \
    PYTHONUNBUFFERED=1

RUN useradd --create-home composer
COPY generate.py /opt/music/generate.py
USER composer
WORKDIR /app

ENTRYPOINT ["/app/.venv/bin/python", "/opt/music/generate.py"]
```

## Edit 2: generate.py

File: `/Users/eronsalling/Developer/ESTech/science-shorts/infra/containers/music-gen/generate.py`.

The current comment gives the wrong reason. `thinking=False` alone does not keep the language model off, because the three `use_cot_*` flags default to `True`. The model stays off only because it is never initialized. Setting the flags to `False` does not change behavior: ACE-Step reads them only inside the branch that uses the language model. Setting them shows the intent in the code.

Edit 2a. Replace this text:

```python
    # The language model is not initialized, because the job turns "thinking" off and generate_music then skips it.
    llm = LLMHandler()
```

with this text:

```python
    # The language model is never initialized, so generate_music cannot use it, and the image does not contain its weights.
    llm = LLMHandler()
```

Edit 2b. Replace this text:

```python
            seed=item["seed"],
            thinking=False,
        )
```

with this text:

```python
            seed=item["seed"],
            thinking=False,
            use_cot_caption=False,
            use_cot_language=False,
            use_cot_metas=False,
        )
```

Change nothing else in the file.

## Edit 3: README

File: `/Users/eronsalling/Developer/ESTech/science-shorts/infra/music-gpu/README.md`.

Edit 3a. Replace this text:

```
- Storage and Artifact Registry cost a few cents per month. The image is larger than the narration image, because it contains the weights of four models (DiT, VAE, text encoder and language model).
```

with this text:

```
- Storage and Artifact Registry cost a few cents per month. The image is larger than the narration image, because it contains the weights of three models (DiT, VAE and text encoder).
```

Edit 3b. Replace this text:

```
- The image contains the weights of ACE-Step's language model (`acestep-5Hz-lm-1.7B`), although the job does not use them. ACE-Step treats that folder as part of the main model and downloads it when a task starts if it is missing.
```

with this text:

```
- The image does not contain the weights of ACE-Step's language model (`acestep-5Hz-lm-1.7B`), because the job never initializes it. ACE-Step treats that folder as part of the main model and downloads it when a task starts if no weights file is in it, so the Dockerfile puts an empty `model.safetensors` there. The build fails if ACE-Step stops accepting the empty file. Turning on "thinking" or the `use_cot_*` options needs the real weights back in the image.
```

Change nothing else in the file.

## Checks

Run each command from `/Users/eronsalling/Developer/ESTech/science-shorts`. Report the full output of each one.

1. Lint the Dockerfile without building it:
   ```
   docker build --check infra/containers/music-gen
   ```
   Expected: no warnings or errors. If Docker is not running, report that and continue with the other checks.
2. Check that generate.py still compiles:
   ```
   python3 -m py_compile infra/containers/music-gen/generate.py && echo COMPILES
   ```
   Expected: `COMPILES`.
3. Check that the old text is gone:
   ```
   grep -n "nvidia/cuda\|deadsnakes\|python3.11-dev\|git clone\|four models\|although the job does not use them" infra/containers/music-gen/Dockerfile infra/music-gpu/README.md
   ```
   Expected: no output.
4. Check that the new text is present:
   ```
   grep -c "ignore_patterns=\['acestep-5Hz-lm-1.7B/\*'\]\|check_main_model_exists\|--no-cache\|--depth 1\|python:3.11-slim-bookworm" infra/containers/music-gen/Dockerfile
   grep -c "use_cot_caption=False\|use_cot_language=False\|use_cot_metas=False" infra/containers/music-gen/generate.py
   ```
   Expected: `5`, then `3`.
5. Show every change. The original files are saved in `/private/tmp/claude-501/s/821210201752/scratchpad/music-gen-before/`:
   ```
   diff -u /private/tmp/claude-501/s/821210201752/scratchpad/music-gen-before/Dockerfile infra/containers/music-gen/Dockerfile
   diff -u /private/tmp/claude-501/s/821210201752/scratchpad/music-gen-before/generate.py infra/containers/music-gen/generate.py
   diff -u /private/tmp/claude-501/s/821210201752/scratchpad/music-gen-before/README.md infra/music-gpu/README.md
   ```
   Expected: the generate.py diff shows only edits 2a and 2b. The README diff shows only edits 3a and 3b.

## Report

Reply with:

- For each edit (1, 2a, 2b, 3a, 3b): applied, or the mismatch that stopped it.
- The full output of checks 1 to 5.
- Any problem you saw but did not fix.
