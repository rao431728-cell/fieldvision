"""Session CRUD and aggregated stats."""
import json

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import db
from scoring import compute_score

router = APIRouter(prefix="/api/sessions", tags=["sessions"])

EVENT_TYPES = [
    "goal", "assist", "shot_on", "shot_off",
    "pass_c", "pass_i", "dribble_w", "dribble_l", "tackle_w", "tackle_l",
    "cross", "interception", "foul", "run", "first_touch", "header",
    "ball_control", "through_ball", "set_piece", "defensive_error", "attacking_move",
]

SCORED_TYPES = [
    "goal", "assist", "shot_on", "shot_off",
    "pass_c", "pass_i", "dribble_w", "dribble_l", "tackle_w", "tackle_l",
]


class SessionIn(BaseModel):
    date: str
    type: str = "match"
    title: str
    format: int | None = None
    notes: str | None = None


def gather_session_stats(session_id: int) -> dict:
    session = db.fetch_one("SELECT * FROM sessions WHERE id = ?", (session_id,))
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    events = db.fetch_all("SELECT * FROM events WHERE session_id = ?", (session_id,))
    counts = {t: 0 for t in SCORED_TYPES}
    for e in events:
        if e["type"] in counts:
            counts[e["type"]] += 1

    passes = counts["pass_c"] + counts["pass_i"]
    fmt = session["format"] or 7
    result = compute_score(fmt, events, None)

    return {
        "session_id": session_id,
        "format": fmt,
        "event_counts": counts,
        "total_events": len(events),
        "pass_accuracy": round(counts["pass_c"] / passes * 100, 1) if passes else None,
        "score": result["score"],
        "band": result["band"],
        "subscores": result["subscores"],
    }


@router.get("/")
def list_sessions():
    return db.fetch_all("SELECT * FROM sessions ORDER BY date DESC")


@router.post("/", status_code=201)
def create_session(body: SessionIn):
    if body.type not in ("match", "training"):
        raise HTTPException(status_code=400, detail="type must be 'match' or 'training'")
    if body.format is not None and body.format not in (5, 7, 11):
        raise HTTPException(status_code=400, detail="format must be 5, 7, or 11")
    result = db.execute(
        """INSERT INTO sessions(date, type, title, format, notes)
           VALUES (?, ?, ?, ?, ?)""",
        (body.date, body.type, body.title, body.format, body.notes),
    )
    return db.fetch_one("SELECT * FROM sessions WHERE id = ?", (result["lastrowid"],))


@router.get("/{session_id}")
def get_session(session_id: int):
    session = db.fetch_one("SELECT * FROM sessions WHERE id = ?", (session_id,))
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session["clips"] = db.fetch_all(
        "SELECT * FROM clips WHERE session_id = ? ORDER BY created_at", (session_id,))
    session["events"] = db.fetch_all(
        "SELECT * FROM events WHERE session_id = ? ORDER BY clip_id, ts_s", (session_id,))
    return session


@router.delete("/{session_id}")
def delete_session(session_id: int):
    result = db.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
    if result["rowcount"] == 0:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"deleted": session_id}


@router.get("/{session_id}/stats")
def session_stats(session_id: int):
    stats = gather_session_stats(session_id)
    db.execute(
        "UPDATE sessions SET performance_score = ?, subscores_json = ? WHERE id = ?",
        (stats["score"], json.dumps(stats["subscores"]), session_id),
    )
    return stats
