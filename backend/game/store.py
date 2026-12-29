"""Database operations shared by every game action."""

from contextlib import contextmanager

from fastapi import HTTPException

from db import get_conn
from game import clock, rules


class Player:
    """One player inside one transaction."""

    def __init__(self, conn, row):
        self.conn, self.row, self.id = conn, row, row["user_id"]
        self.day = clock.local(row["tz_min"]).strftime("%Y-%m-%d")

    def one(self, sql, *params):
        return self.conn.execute(sql, (self.id, *params)).fetchone()

    def all(self, sql, *params):
        return self.conn.execute(sql, (self.id, *params)).fetchall()

    def run(self, sql, *params):
        return self.conn.execute(sql, params)

    @property
    def level(self) -> int:
        return rules.level_for_xp(self.row["xp"])

    def refresh(self):
        self.row = self.one("SELECT * FROM game_players WHERE user_id = ?")

    # ---- ledger

    def has_event(self, key: str) -> bool:
        return self.one("SELECT 1 AS x FROM game_events WHERE user_id = ? AND key = ?", key) is not None

    def count(self, kind: str, since: str, ref: str | None = None) -> int:
        sql = "SELECT COUNT(*) AS n FROM game_events WHERE user_id = ? AND kind = ? AND day >= ?"
        params = [kind, since]
        if ref is not None:
            sql += " AND ref = ?"
            params.append(ref)
        return self.one(sql, *params)["n"]

    def record(self, key: str, kind: str, ref: str = "", xp: int = 0, coins: int = 0) -> dict:
        """Write one ledger row and move the balances with it."""
        if self.has_event(key):
            return {"xp": 0, "coins": 0, "repeat": True}
        if self.row["coins"] + coins < 0:
            raise HTTPException(status_code=409, detail="Not enough Mate Coins")
        before = self.level
        self.run(
            "INSERT INTO game_events (user_id, key, kind, ref, day, xp, coins, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            self.id, key, kind, ref, self.day, xp, coins, clock.iso(clock.now()),
        )
        self.run("UPDATE game_players SET xp = xp + ?, coins = coins + ? WHERE user_id = ?", xp, coins, self.id)
        self.refresh()
        out = {"xp": xp, "coins": coins, "repeat": False}
        if self.level > before:
            out["level_up"] = self.level
        return out

    def reward(self, key: str, kind: str, ref: str = "", rate: str | None = None) -> dict:
        """Record an action, paying its fixed reward until the daily cap."""
        xp, coins = rules.REWARDS[rate or kind]
        cap = rules.DAILY_CAPS.get(kind)
        if cap is not None and self.count(kind, self.day) >= cap:
            xp = coins = 0
        return self.record(key, kind, ref, xp, coins)

    # ---- unlocks and items

    def unlock(self, kind: str, ref: str) -> bool:
        """True the first time."""
        cur = self.run(
            "INSERT INTO game_unlocks (user_id, kind, ref, at) VALUES (?, ?, ?, ?) "
            "ON CONFLICT (user_id, kind, ref) DO NOTHING",
            self.id, kind, ref, clock.iso(clock.now()),
        )
        return cur.rowcount > 0

    def unlocked(self, kind: str) -> dict[str, str]:
        rows = self.all("SELECT ref, at FROM game_unlocks WHERE user_id = ? AND kind = ? ORDER BY at, ref", kind)
        return {r["ref"]: r["at"] for r in rows}

    def items(self) -> dict[str, int]:
        return {r["item"]: r["qty"] for r in self.all("SELECT item, qty FROM game_items WHERE user_id = ? AND qty > 0")}

    def give(self, item: str, qty: int):
        self.run(
            "INSERT INTO game_items (user_id, item, qty) VALUES (?, ?, ?) "
            "ON CONFLICT (user_id, item) DO UPDATE SET qty = game_items.qty + excluded.qty",
            self.id, item, qty,
        )

    def take(self, item: str, qty: int):
        cur = self.run(
            "UPDATE game_items SET qty = qty - ? WHERE user_id = ? AND item = ? AND qty >= ?",
            qty, self.id, item, qty,
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=409, detail="Not enough ingredients")

    # ---- creatures

    def creatures(self):
        return self.all("SELECT * FROM game_creatures WHERE user_id = ? ORDER BY met_at, id")

    def creature(self, cid: str):
        row = self.one("SELECT * FROM game_creatures WHERE user_id = ? AND id = ?", cid)
        if row is None:
            raise HTTPException(status_code=404, detail="Creature not found")
        return row

    def befriend(self, cid: str, points: int) -> int | None:
        """Friendship only ever grows. Returns the new level if it rose."""
        old = self.creature(cid)["friendship"]
        new = min(rules.FRIENDSHIP_MAX, old + points)
        self.run("UPDATE game_creatures SET friendship = ? WHERE user_id = ? AND id = ?", new, self.id, cid)
        level = rules.friendship_level(new)
        return level if level > rules.friendship_level(old) else None

    def meet(self, cid: str, slot: int | None = None):
        self.run(
            "INSERT INTO game_creatures (user_id, id, form, look, team_slot, met_at) VALUES (?, ?, ?, ?, ?, ?) "
            "ON CONFLICT (user_id, id) DO NOTHING",
            self.id, cid, cid, cid, slot, clock.iso(clock.now()),
        )
        self.unlock("dex", cid)


@contextmanager
def player(user_id: int, tz_min: int | None = None):
    """Open a transaction holding this player's row lock.

    The no-op UPDATE takes the write lock first (a row lock on PostgreSQL,
    the file lock on SQLite), so two taps or two devices are handled one
    after the other instead of racing.
    """
    conn = get_conn()
    try:
        if tz_min is None:
            conn.execute("UPDATE game_players SET xp = xp WHERE user_id = ?", (user_id,))
        else:
            conn.execute("UPDATE game_players SET tz_min = ? WHERE user_id = ?", (tz_min, user_id))
        row = conn.execute("SELECT * FROM game_players WHERE user_id = ?", (user_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=409, detail="The adventure has not started yet")
        yield Player(conn, row)
        conn.commit()
    finally:
        conn.close()
