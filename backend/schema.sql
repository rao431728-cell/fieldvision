CREATE TABLE IF NOT EXISTS sessions(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'match',  -- match or training
    title TEXT NOT NULL,                 -- "vs Red Star FC" or "Dribbling drills"
    format INTEGER,                      -- 5, 7, or 11 (null for training)
    notes TEXT,
    performance_score REAL,
    subscores_json TEXT,
    coaching_json TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS clips(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    duration_s REAL,
    status TEXT DEFAULT 'uploaded',  -- uploaded|analyzing|review|done|failed
    progress INTEGER DEFAULT 0,
    error TEXT,
    analysis_json TEXT,              -- full Gemini analysis response
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clip_id INTEGER NOT NULL REFERENCES clips(id) ON DELETE CASCADE,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    ts_s REAL,
    detail TEXT,
    source TEXT DEFAULT 'gemini'  -- gemini or manual
);
