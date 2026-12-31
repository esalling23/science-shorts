# Cloud Run GPUs run on x86_64 hosts. Build with --platform=linux/amd64 (see README.md).
FROM python:3.11-slim

# torchcodec, a dependency of voxcpm, needs the ffmpeg libraries.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

ARG VOXCPM_VERSION=2.0.3
RUN pip install --no-cache-dir "voxcpm==${VOXCPM_VERSION}"

# The weights are public (Apache-2.0). They are baked into the image, so a task does not download them on every start.
ARG MODEL_REVISION=7936080b41163874f38610f46f438e2c0757f9fd
RUN python -c "from huggingface_hub import snapshot_download; snapshot_download('openbmb/VoxCPM2', revision='${MODEL_REVISION}', local_dir='/models/VoxCPM2')"

ENV MODEL_DIR=/models/VoxCPM2 \
    HF_HUB_OFFLINE=1 \
    PYTHONUNBUFFERED=1

RUN useradd --create-home narrator
USER narrator
WORKDIR /app
COPY narrate.py .

ENTRYPOINT ["python", "narrate.py"]
