"""Clip upload, Gemini analysis, and status polling."""
import json
import re
import subprocess
import time
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, HTTPException, UploadFile

import db
import gemini

router = APIRouter(prefix="/api/clips", tags=["clips"])

CLIPS_DIR = Path.home() / "fieldvision" / "data" / "clips"


def _probe_duration(path: Path) -> float | None:
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
            capture_output=True, text=True, timeout=30,
        )
        return round(float(out.stdout.strip()), 2)
    except Exception:
        return None


@router.post("/upload/{session_id}", status_code=201)
async def upload_clip(session_id: int, file: UploadFile, background_tasks: BackgroundTasks):
    session = db.fetch_one("SELECT id FROM sessions WHERE id = ?", (session_id,))
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    CLIPS_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = re.sub(r"[^A-Za-z0-9._-]", "_", file.filename)
    dest = CLIPS_DIR / f"s{session_id}_{int(time.time())}_{safe_name}"
    with dest.open("wb") as f:
        while chunk := await file.read(1024 * 1024):
            f.write(chunk)

    duration = _probe_duration(dest)
    result = db.execute(
        "INSERT INTO clips(session_id, filename, duration_s) VALUES (?, ?, ?)",
        (session_id, dest.name, duration),
    )
    clip_id = result["lastrowid"]

    background_tasks.add_task(_run_analysis, clip_id)

    return {"clip_id": clip_id, "filename": dest.name, "duration_s": duration, "status": "analyzing"}


@router.get("/{clip_id}")
def get_clip(clip_id: int):
    clip = db.fetch_one("SELECT * FROM clips WHERE id = ?", (clip_id,))
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    clip["events"] = db.fetch_all(
        "SELECT * FROM events WHERE clip_id = ? ORDER BY ts_s", (clip_id,))
    if clip["analysis_json"]:
        try:
            clip["analysis"] = json.loads(clip["analysis_json"])
        except json.JSONDecodeError:
            clip["analysis"] = None
    else:
        clip["analysis"] = None
    return clip


def _run_analysis(clip_id: int):
    clip = db.fetch_one("SELECT * FROM clips WHERE id = ?", (clip_id,))
    if not clip:
        return
    try:
        db.execute("UPDATE clips SET status = 'analyzing', progress = 20 WHERE id = ?", (clip_id,))
        video_path = CLIPS_DIR / clip["filename"]
        if not video_path.exists():
            raise FileNotFoundError(f"video file missing: {video_path}")

        result = gemini.analyze_clip(str(video_path))
        if result is None:
            raise RuntimeError("Gemini analysis returned no result")

        db.execute("UPDATE clips SET progress = 80 WHERE id = ?", (clip_id,))

        db.execute("DELETE FROM events WHERE clip_id = ? AND source = 'gemini'", (clip_id,))
        for event in result.get("events", []):
            db.execute(
                """INSERT INTO events(clip_id, session_id, type, ts_s, detail, source)
                   VALUES (?, ?, ?, ?, ?, 'gemini')""",
                (clip_id, clip["session_id"], event.get("type", ""),
                 event.get("timestamp_s"), event.get("detail")),
            )

        db.execute(
            """UPDATE clips SET status = 'done', progress = 100, error = NULL,
               analysis_json = ? WHERE id = ?""",
            (json.dumps(result), clip_id),
        )
    except Exception as e:
        db.execute(
            "UPDATE clips SET status = 'failed', error = ? WHERE id = ?",
            (str(e), clip_id),
        )


@router.post("/{clip_id}/reanalyze")
def reanalyze_clip(clip_id: int, background_tasks: BackgroundTasks):
    clip = db.fetch_one("SELECT * FROM clips WHERE id = ?", (clip_id,))
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")

    db.execute(
        "UPDATE clips SET status = 'analyzing', progress = 0, error = NULL WHERE id = ?",
        (clip_id,),
    )
    background_tasks.add_task(_run_analysis, clip_id)
    return {"clip_id": clip_id, "status": "analyzing"}


@router.get("/{clip_id}/status")
def clip_status(clip_id: int):
    clip = db.fetch_one(
        "SELECT status, progress, error FROM clips WHERE id = ?", (clip_id,))
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    return clip
