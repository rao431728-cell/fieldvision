"""Coaching generation via Gemini."""
import json

from fastapi import APIRouter, HTTPException

import db
import gemini
from routers.matches import gather_session_stats

router = APIRouter(prefix="/api/coaching", tags=["coaching"])


def _session_history(exclude_id: int) -> dict:
    sessions = db.fetch_all(
        "SELECT id, performance_score FROM sessions WHERE id != ?", (exclude_id,))
    if not sessions:
        return {"sessions_played": 0}

    rows = db.fetch_all(
        "SELECT type, COUNT(*) AS n FROM events WHERE session_id != ? GROUP BY type",
        (exclude_id,),
    )
    n = len(sessions)
    per_session = {r["type"]: round(r["n"] / n, 2) for r in rows}
    scores = [s["performance_score"] for s in sessions if s["performance_score"] is not None]

    return {
        "sessions_played": n,
        "avg_events_per_session": per_session,
        "avg_score": round(sum(scores) / len(scores), 1) if scores else None,
    }


@router.post("/generate/{session_id}")
def generate_coaching(session_id: int):
    stats = gather_session_stats(session_id)
    history = _session_history(session_id)

    coaching = gemini.generate_coaching(stats, history)
    if coaching is None:
        raise HTTPException(status_code=502, detail="Gemini coaching generation failed")

    db.execute("UPDATE sessions SET coaching_json = ? WHERE id = ?",
               (json.dumps(coaching), session_id))
    return coaching


@router.get("/{session_id}")
def get_coaching(session_id: int):
    session = db.fetch_one("SELECT coaching_json FROM sessions WHERE id = ?", (session_id,))
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if not session["coaching_json"]:
        raise HTTPException(status_code=404, detail="No coaching generated yet")
    return json.loads(session["coaching_json"])
