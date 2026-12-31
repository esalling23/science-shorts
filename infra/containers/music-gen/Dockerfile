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
