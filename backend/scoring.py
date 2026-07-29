"""Performance score algorithm for a left winger.

Each component: sub = clamp(value / target, 0, 1.2) * 100
Pass accuracy uses a 50% floor: sub = clamp((acc - 50) / (target - 50), 0, 1.2) * 100
Missing components (e.g. no physical stats yet) are dropped and remaining
weights renormalized. Final score = weighted sum, clamped to 0-100.
"""

# {component: (weight, {format: target})}
WEIGHTS = {
    "goals":            (0.20, {11: 0.5, 7: 1.0, 5: 1.5}),
    "assists":          (0.12, {11: 0.4, 7: 0.8, 5: 1.0}),
    "shots_on":         (0.08, {11: 2,   7: 3,   5: 4}),
    "dribbles_won":     (0.15, {11: 4,   7: 4,   5: 5}),
    "pass_acc":         (0.10, {11: 78,  7: 80,  5: 82}),
    "sprints_per_10min": (0.10, {11: 3.5, 7: 3.0, 5: 2.5}),
    "distance_m_per_min": (0.08, {11: 105, 7: 110, 5: 115}),
    "top_speed_kmh":    (0.07, {11: 30,  7: 29,  5: 28}),
    "tackles_won":      (0.05, {11: 1,   7: 1.5, 5: 2}),
    "involvement":      (0.05, {11: 1.0, 7: 1.3, 5: 1.6}),
}

BANDS = [(85, "Elite"), (75, "Excellent"), (65, "Good"), (50, "Average")]


def _clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


def _band(score: float) -> str:
    for threshold, name in BANDS:
        if score >= threshold:
            return name
    return "Needs Work"


def _count(events: list[dict], *types: str) -> int:
    return sum(1 for e in events if e.get("type") in types)


def compute_score(match_format: int, events: list[dict], physical_stats: dict | None = None) -> dict:
    """Compute the 0-100 performance score.

    match_format: 5, 7, or 11
    events: list of event dicts with a "type" key
    physical_stats: optional dict with filmed_minutes, distance_m,
                    top_speed_kmh, sprint_count
    """
    if match_format not in (5, 7, 11):
        match_format = 11
    physical_stats = physical_stats or {}

    # --- Build component values (None = missing, component skipped) ---
    values: dict[str, float | None] = {
        "goals": _count(events, "goal"),
        "assists": _count(events, "assist"),
        "shots_on": _count(events, "shot_on"),
        "dribbles_won": _count(events, "dribble_w"),
        "tackles_won": _count(events, "tackle_w"),
    }

    pass_c = _count(events, "pass_c")
    pass_i = _count(events, "pass_i")
    values["pass_acc"] = (pass_c / (pass_c + pass_i) * 100) if (pass_c + pass_i) > 0 else None

    filmed_min = physical_stats.get("filmed_minutes")
    if filmed_min and filmed_min > 0:
        sprint_count = physical_stats.get("sprint_count")
        distance_m = physical_stats.get("distance_m")
        values["sprints_per_10min"] = (sprint_count / filmed_min * 10) if sprint_count is not None else None
        values["distance_m_per_min"] = (distance_m / filmed_min) if distance_m is not None else None
        values["involvement"] = len(events) / filmed_min
    else:
        values["sprints_per_10min"] = None
        values["distance_m_per_min"] = None
        values["involvement"] = None

    values["top_speed_kmh"] = physical_stats.get("top_speed_kmh")

    # --- Score each present component ---
    subscores: dict[str, float] = {}
    total_weight = 0.0
    weighted_sum = 0.0
    for name, (weight, targets) in WEIGHTS.items():
        value = values.get(name)
        if value is None:
            continue
        target = targets[match_format]
        if name == "pass_acc":
            sub = _clamp((value - 50) / (target - 50), 0, 1.2) * 100
        else:
            sub = _clamp(value / target, 0, 1.2) * 100
        subscores[name] = round(sub, 1)
        weighted_sum += weight * sub
        total_weight += weight

    # Renormalize over the weights actually present
    score = _clamp(weighted_sum / total_weight, 0, 100) if total_weight > 0 else 0.0
    score = round(score, 1)

    return {"score": score, "band": _band(score), "subscores": subscores}
