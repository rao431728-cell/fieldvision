"""Event CRUD — manual corrections to Gemini-detected events."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import db

router = APIRouter(prefix="/api/events", tags=["events"])


class EventIn(BaseModel):
    clip_id: int
    session_id: int
    type: str
    ts_s: float | None = None
    detail: str | None = None
    source: str = "manual"


@router.get("/clip/{clip_id}")
def list_clip_events(clip_id: int):
    return db.fetch_all(
        "SELECT * FROM events WHERE clip_id = ? ORDER BY ts_s", (clip_id,))


@router.post("/", status_code=201)
def create_event(body: EventIn):
    clip = db.fetch_one("SELECT id FROM clips WHERE id = ?", (body.clip_id,))
    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")
    result = db.execute(
        "INSERT INTO events(clip_id, session_id, type, ts_s, detail, source) VALUES (?, ?, ?, ?, ?, ?)",
        (body.clip_id, body.session_id, body.type, body.ts_s, body.detail, body.source),
    )
    return db.fetch_one("SELECT * FROM events WHERE id = ?", (result["lastrowid"],))


@router.delete("/{event_id}")
def delete_event(event_id: int):
    result = db.execute("DELETE FROM events WHERE id = ?", (event_id,))
    if result["rowcount"] == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"deleted": event_id}
