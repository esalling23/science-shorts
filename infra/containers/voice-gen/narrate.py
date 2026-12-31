"""Generates narration with VoxCPM2 for the items of one Cloud Run job execution.

The pipeline writes <GENERATIONS_DIR>/<RUN_PREFIX>/manifest.json before it starts the execution:

    {
      "voice": {"referenceFile": "voice.wav", "transcript": "optional transcript of the clip"},
      "options": {"cfgValue": 2.0, "inferenceTimesteps": 10},
      "items": [{"id": "narration", "text": "..."}]
    }

Task n of N generates every item whose position modulo N is n, and writes <GENERATIONS_DIR>/<RUN_PREFIX>/out/<id>.wav.
The logs contain counts and timings only, never the text, the audio or file names, because the voice data must stay private.
"""

import json
import os
import re
import shutil
import sys
import tempfile
import time
from pathlib import Path

MODEL_DIR = os.environ.get("MODEL_DIR", "/models/VoxCPM2")
ITEM_ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


def log(event: str, **fields) -> None:
    # Cloud Logging reads one JSON object per line from stdout as a structured entry.
    print(json.dumps({"severity": fields.pop("severity", "INFO"), "event": event, **fields}), flush=True)


def inside(base: Path, relative: str) -> Path:
    """Returns base/relative, and refuses a path that leaves base."""
    candidate = (base / relative).resolve()
    if base.resolve() not in candidate.parents:
        raise ValueError("path leaves its folder")
    return candidate


def main() -> int:
    task_index = int(os.environ.get("CLOUD_RUN_TASK_INDEX", "0"))
    task_count = int(os.environ.get("CLOUD_RUN_TASK_COUNT", "1"))
    run_prefix = os.environ["RUN_PREFIX"]
    jobs_dir = Path(os.environ["GENERATIONS_DIR"])
    voice_dir = Path(os.environ["REFERENCES_DIR"])
    run_dir = inside(jobs_dir, run_prefix)

    manifest = json.loads((run_dir / "manifest.json").read_text())
    items = [item for position, item in enumerate(manifest["items"]) if position % task_count == task_index]
    context = {"run": run_prefix.rsplit("/", 1)[-1], "task": task_index, "tasks": task_count}
    log("task_started", items=len(items), **context)
    if not items:
        return 0

    started = time.monotonic()
    import soundfile as sf
    from voxcpm import VoxCPM

    model = VoxCPM.from_pretrained(MODEL_DIR, load_denoiser=False)
    sample_rate = model.tts_model.sample_rate
    log("model_loaded", seconds=round(time.monotonic() - started, 1), **context)

    voice = manifest["voice"]
    reference = str(inside(voice_dir, voice["referenceFile"]))
    clone_args = {"reference_wav_path": reference}
    if voice.get("transcript"):
        # Passing the clip and its transcript as the prompt as well gives the closest match to the voice.
        clone_args.update(prompt_wav_path=reference, prompt_text=voice["transcript"])
    options = manifest.get("options", {})

    out_dir = run_dir / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    for item in items:
        if not ITEM_ID.match(item["id"]):
            raise ValueError("item id must be 1 to 64 letters, digits, '_' or '-'")
        began = time.monotonic()
        wav = model.generate(
            text=item["text"],
            cfg_value=options.get("cfgValue", 2.0),
            inference_timesteps=options.get("inferenceTimesteps", 10),
            **clone_args,
        )
        seconds = round(time.monotonic() - began, 2)
        audio_seconds = round(len(wav) / sample_rate, 2)
        # Cloud Storage FUSE uploads a file when it is closed, so the file is written locally and copied in one step.
        with tempfile.NamedTemporaryFile(suffix=".wav") as local:
            sf.write(local.name, wav, sample_rate)
            shutil.copyfile(local.name, out_dir / f"{item['id']}.wav")
        log(
            "item_generated",
            characters=len(item["text"]),
            audio_seconds=audio_seconds,
            generate_seconds=seconds,
            rtf=round(seconds / audio_seconds, 3) if audio_seconds else None,
            **context,
        )

    log("task_finished", seconds=round(time.monotonic() - started, 1), **context)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:  # noqa: BLE001
        # Only the error type is logged, because a message or traceback can contain the text or a file name.
        log("task_failed", severity="ERROR", error=type(error).__name__)
        sys.exit(1)
