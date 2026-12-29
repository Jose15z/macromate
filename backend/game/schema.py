"""Game tables. Portable SQL: the same text runs on SQLite and PostgreSQL.

Every balance change is a row in game_events keyed by (user_id, key), so
replaying a request can never pay twice. xp/coins on game_players are a
cache of that ledger, updated in the same transaction.
"""


def statements(user_id_type: str) -> list[str]:
    owner = f"user_id {user_id_type} NOT NULL REFERENCES users(id) ON DELETE CASCADE"
    return [
        f"""CREATE TABLE IF NOT EXISTS game_players (
            user_id {user_id_type} PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            companion TEXT NOT NULL,
            habitat TEXT NOT NULL DEFAULT 'meadow',
            xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
            coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
            tz_min INTEGER NOT NULL DEFAULT 0,
            last_gather TEXT NOT NULL,
            created_at TEXT NOT NULL
        )""",
        f"""CREATE TABLE IF NOT EXISTS game_creatures (
            {owner},
            id TEXT NOT NULL,
            form TEXT NOT NULL,
            look TEXT NOT NULL,
            aurora INTEGER NOT NULL DEFAULT 0,
            nickname TEXT NOT NULL DEFAULT '',
            friendship INTEGER NOT NULL DEFAULT 0 CHECK (friendship >= 0),
            favorite INTEGER NOT NULL DEFAULT 0,
            accessory TEXT NOT NULL DEFAULT '',
            team_slot INTEGER,
            met_at TEXT NOT NULL,
            PRIMARY KEY (user_id, id)
        )""",
        f"""CREATE TABLE IF NOT EXISTS game_items (
            {owner},
            item TEXT NOT NULL,
            qty INTEGER NOT NULL CHECK (qty >= 0),
            PRIMARY KEY (user_id, item)
        )""",
        f"""CREATE TABLE IF NOT EXISTS game_unlocks (
            {owner},
            kind TEXT NOT NULL,
            ref TEXT NOT NULL,
            at TEXT NOT NULL,
            PRIMARY KEY (user_id, kind, ref)
        )""",
        f"""CREATE TABLE IF NOT EXISTS game_decor (
            {owner},
            habitat TEXT NOT NULL,
            slot INTEGER NOT NULL,
            item TEXT NOT NULL,
            PRIMARY KEY (user_id, habitat, slot)
        )""",
        f"""CREATE TABLE IF NOT EXISTS game_events (
            {owner},
            key TEXT NOT NULL,
            kind TEXT NOT NULL,
            ref TEXT NOT NULL DEFAULT '',
            day TEXT NOT NULL,
            xp INTEGER NOT NULL DEFAULT 0,
            coins INTEGER NOT NULL DEFAULT 0,
            at TEXT NOT NULL,
            PRIMARY KEY (user_id, key)
        )""",
        "CREATE INDEX IF NOT EXISTS idx_game_events_kind_day ON game_events(user_id, kind, day)",
    ]
