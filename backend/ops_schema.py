"""Tables for running the service: daily use, budget counters and errors.

Portable SQL, like game/schema.py. `usage_daily` belongs to an account and is
deleted with it. `daily_counters` and `error_log` hold no personal data.
"""


def statements(user_id_type: str) -> list[str]:
    return [
        f"""CREATE TABLE IF NOT EXISTS usage_daily (
            user_id {user_id_type} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            day TEXT NOT NULL,
            kind TEXT NOT NULL,
            n INTEGER NOT NULL CHECK (n >= 0),
            PRIMARY KEY (user_id, day, kind)
        )""",
        """CREATE TABLE IF NOT EXISTS daily_counters (
            day TEXT NOT NULL,
            name TEXT NOT NULL,
            n INTEGER NOT NULL CHECK (n >= 0),
            PRIMARY KEY (day, name)
        )""",
        """CREATE TABLE IF NOT EXISTS error_log (
            id TEXT PRIMARY KEY,
            source TEXT NOT NULL,
            kind TEXT NOT NULL,
            place TEXT NOT NULL,
            n INTEGER NOT NULL,
            first_at TEXT NOT NULL,
            last_at TEXT NOT NULL,
            notified_at TEXT
        )""",
    ]
