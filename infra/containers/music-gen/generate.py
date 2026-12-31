"""Generates instrumental music with ACE-Step 1.5 for the items of one Cloud Run job execution.

The pipeline writes <GENERATIONS_DIR>/<RUN_PREFIX>/manifest.json before it starts the execution:

{
  "options": {"durationSeconds": 30, "inferenceSteps": 8, "shift": 3.0},
  "items": [{"id": "sample-01", "caption": "Playful pizzicato strings ...", "seed": 123456789}]
}

Task n of N generates every item whose position modulo N is n, and writes <GENERATIONS_DIR>/<RUN_PREFIX>/out/<id>.flac.
The logs contain counts and timings only, the same as the narration job.
"""

import json
import os
import re
import shutil
import sys
import tempfile
import time
from pathlib import Path

PROJECT_ROOT = "/app"
MODEL_CONFIG = "acestep-v15-turbo"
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
    run_dir = inside(jobs_dir, run_prefix)

    manifest = json.loads((run_dir / "manifest.json").read_text())
    items = [item for position, item in enumerate(manifest["items"]) if position % task_count == task_index]
    context = {"run": run_prefix.rsplit("/", 1)[-1], "task": task_index, "tasks": task_count}
    log("task_started", items=len(items), **context)
    if not items:
        return 0
    for item in items:
        if not ITEM_ID.match(item["id"]):
            raise ValueError("item id must be 1 to 64 letters, digits, '_' or '-'")

    started = time.monotonic()
    from acestep.handler import AceStepHandler
    from acestep.inference import GenerationConfig, GenerationParams, generate_music
    from acestep.llm_inference import LLMHandler

    dit = AceStepHandler()
    # initialize_service reports a failure in its return value instead of raising an exception.
    _, ready = dit.initialize_service(project_root=PROJECT_ROOT, config_path=MODEL_CONFIG, device="cuda")
    if not ready:
        raise RuntimeError("the model did not load")
    # The language model is never initialized, so generate_music cannot use it, and the image does not contain its weights.
    llm = LLMHandler()
    log("model_loaded", seconds=round(time.monotonic() - started, 1), **context)

    options = manifest.get("options", {})
    duration = options.get("durationSeconds", 30)
    out_dir = run_dir / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    for item in items:
        began = time.monotonic()
        params = GenerationParams(
            caption=item["caption"],
            lyrics="[Instrumental]",
            instrumental=True,
            duration=duration,
            inference_steps=options.get("inferenceSteps", 8),
            shift=options.get("shift", 3.0),
            seed=item["seed"],
            thinking=False,
            use_cot_caption=False,
            use_cot_language=False,
            use_cot_metas=False,
        )
        config = GenerationConfig(batch_size=1, audio_format="flac", use_random_seed=False, seeds=[item["seed"]])
        with tempfile.TemporaryDirectory() as local:
            result = generate_music(dit, llm, params, config, save_dir=local)
            if not result.success or not result.audios:
                log("item_failed", severity="ERROR", **context)
                return 1
            # Cloud Storage FUSE uploads a file when it is closed, so the model writes locally and the file is copied in one step.
            shutil.copyfile(result.audios[0]["path"], out_dir / f"{item['id']}.flac")
        seconds = round(time.monotonic() - began, 2)
        log(
            "item_generated",
            caption_characters=len(item["caption"]),
            audio_seconds=duration,
            generate_seconds=seconds,
            rtf=round(seconds / duration, 3) if duration else None,
            **context,
        )

    log("task_finished", seconds=round(time.monotonic() - started, 1), **context)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:  # noqa: BLE001
        # Only the error type is logged, the same as the narration job.
        log("task_failed", severity="ERROR", error=type(error).__name__)
        sys.exit(1)
