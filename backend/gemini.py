"""Gemini integration: footage analysis and AI coaching."""
import json
import os
import re
import time

from google import genai

MODEL = "gemini-3.5-flash-lite"

_client = None


def _get_client() -> genai.Client | None:
    global _client
    if _client is not None:
        return _client
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        print("gemini: GEMINI_API_KEY not set")
        return None
    _client = genai.Client(api_key=api_key)
    return _client


def _parse_json(text: str) -> dict | None:
    """Extract a JSON object from a model response (handles ```json fences)."""
    text = text.strip()
    fence = re.search(r"```(?:json)?\s*(.*?)```", text, re.DOTALL)
    if fence:
        text = fence.group(1).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find("{"), text.rfind("}")
        if start != -1 and end > start:
            try:
                return json.loads(text[start:end + 1])
            except json.JSONDecodeError:
                pass
    return None


ANALYZE_PROMPT = """You are an elite soccer coach doing a detailed video review for a player.

Watch this footage carefully. This is either match footage or training footage of a soccer player.

Analyze EXACTLY what you see — do not guess or assume. Be specific about timestamps.

Return ONLY a JSON object in this exact format:
{
  "overview": "3-5 sentence detailed description of what happens in the footage",
  "events": [
    {
      "type": "<event type>",
      "timestamp_s": <seconds from start>,
      "detail": "<exactly what happened — be specific about body positioning, decisions, outcome>"
    }
  ],
  "technique": {
    "good": ["<specific technical things done well, reference the moment>"],
    "improve": ["<specific technical issues, reference the moment>"]
  },
  "tactical": "<analysis of positioning, movement off the ball, decision making>",
  "coaching": {
    "verdict": "<1 sentence overall assessment>",
    "strengths": ["<specific strengths shown in this footage>"],
    "work_on": ["<specific things to work on based on what you saw>"],
    "drills": ["<targeted drill recommendations based on the weaknesses>"]
  }
}

Event types to use:
goal, assist, shot_on, shot_off, pass_c, pass_i, dribble_w, dribble_l,
tackle_w, tackle_l, cross, interception, foul, run, first_touch, header,
ball_control, through_ball, set_piece, defensive_error, attacking_move

IMPORTANT:
- Only log events you can CLEARLY see happening
- Be precise with timestamps
- If the footage quality is poor or the action is unclear, say so
- Focus on accuracy — it is better to report fewer events correctly than many events wrong
- Describe technique specifically (foot used, body shape, weight of pass, etc.)"""


def analyze_clip(video_path: str) -> dict | None:
    """Upload a video to Gemini and return full analysis or None."""
    client = _get_client()
    if client is None:
        return None
    try:
        video_file = client.files.upload(file=video_path)
        deadline = time.time() + 300
        while video_file.state == "PROCESSING":
            if time.time() > deadline:
                print("gemini: upload processing timed out")
                return None
            time.sleep(2)
            video_file = client.files.get(name=video_file.name)
        if video_file.state != "ACTIVE":
            print(f"gemini: file state {video_file.state}")
            return None

        response = client.models.generate_content(
            model=MODEL, contents=[video_file, ANALYZE_PROMPT]
        )
        result = _parse_json(response.text)
        if result is None:
            print("gemini: could not parse analyze response")
            print(f"gemini: raw response: {response.text[:500]}")
            return None
        return result
    except Exception as e:
        print(f"gemini: analyze_clip failed: {e}")
        return None


COACHING_PROMPT = """You are an elite soccer coach reviewing a player's session.

Session stats:
{session_stats}

Previous sessions averages:
{history}

Give honest, specific coaching feedback. Return ONLY a JSON object:
{{
  "verdict": "<1 sentence overall assessment of this session>",
  "strengths": ["<2-4 specific strengths, reference the numbers>"],
  "work_on": ["<2-4 specific areas to improve, reference the numbers>"],
  "drills": ["<2-4 concrete drills targeting weaknesses — describe each drill briefly>"],
  "focus": "<the ONE thing to focus on next session>"
}}

Be direct and specific. Reference actual numbers. No generic advice."""


def generate_coaching(session_stats: dict, history: dict) -> dict | None:
    """Return coaching feedback or None."""
    client = _get_client()
    if client is None:
        return None
    try:
        prompt = COACHING_PROMPT.format(
            session_stats=json.dumps(session_stats, indent=2),
            history=json.dumps(history, indent=2),
        )
        response = client.models.generate_content(model=MODEL, contents=prompt)
        result = _parse_json(response.text)
        if result is None:
            print("gemini: could not parse coaching response")
            return None
        return result
    except Exception as e:
        print(f"gemini: generate_coaching failed: {e}")
        return None
