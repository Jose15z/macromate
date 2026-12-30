"""Game actions. Each takes a locked Player and returns what happened."""

from fastapi import HTTPException

from db import get_conn
from game import clock, content, rules
from game.store import Player


def _fail(status: int, detail: str):
    raise HTTPException(status_code=status, detail=detail)


# ---------- starting ----------

def start(user_id: int, starter: str, nickname: str, tz_min: int):
    """Create the player. Calling it twice changes nothing."""
    if starter not in content.STARTERS:
        _fail(422, "Choose one of the starter creatures")
    now = clock.iso(clock.now())
    conn = get_conn()
    try:
        cur = conn.execute(
            "INSERT INTO game_players (user_id, companion, tz_min, last_gather, created_at) VALUES (?, ?, ?, ?, ?) "
            "ON CONFLICT (user_id) DO NOTHING",
            (user_id, content.COMPANION, tz_min, now, now),
        )
        if cur.rowcount:
            p = Player(conn, conn.execute("SELECT * FROM game_players WHERE user_id = ?", (user_id,)).fetchone())
            p.meet(content.COMPANION, slot=0)
            p.meet(starter, slot=1)
            if nickname:
                p.run("UPDATE game_creatures SET nickname = ? WHERE user_id = ? AND id = ?", nickname, p.id, starter)
            p.unlock("habitat", "meadow")
            p.unlock("behavior", f"{content.COMPANION}:tree_nap")
            for item in ("strawberry", "oats"):
                p.give(item, 3)
            p.give("milk", 2)
            p.reward("start", "start")
        conn.commit()
    finally:
        conn.close()


# ---------- reading state ----------

def _windows_open(p: Player) -> list[int]:
    hour = clock.local(p.row["tz_min"]).hour
    return [i for i, h in enumerate(rules.VISIT_WINDOWS) if hour >= h]


def next_visit(p: Player) -> dict | None:
    """The first unclaimed visitor of the day, rolled reproducibly."""
    for w in _windows_open(p):
        key = f"visit:{p.day}:{w}"
        if p.has_event(key):
            continue
        r = rules.rng(p.id, key, p.row["habitat"])
        known = {c["id"] for c in p.creatures()}
        pool = [c for c in content.WILD if p.row["habitat"] in c["habitats"]]
        weights = [
            rules.RARITY_WEIGHT[c["rarity"]] * (1 if c["id"] in known else rules.UNDISCOVERED_BOOST) for c in pool
        ]
        c = r.choices(pool, weights)[0]
        return {
            "key": key, "creature": c["id"], "behavior": r.choice(c["behaviors"]),
            "aurora": r.random() < rules.AURORA_ODDS, "is_new": c["id"] not in known,
        }
    return None


def _team(p: Player):
    return [c for c in p.creatures() if c["team_slot"] is not None]


def _harvest(p: Player) -> tuple[list[str], int]:
    """What the team has found since the last collection, and hours counted."""
    elapsed = (clock.now() - clock.parse(p.row["last_gather"])).total_seconds() / 3600
    hours = max(0, min(rules.GATHER_MAX_HOURS, elapsed))
    per_helper = int(hours // rules.GATHER_HOURS_PER_ITEM)
    if per_helper == 0:
        return [], int(hours)
    r = rules.rng(p.id, "gather", p.row["last_gather"])
    local_pool = content.HABITATS[p.row["habitat"]]["ingredients"]
    found = []
    for c in _team(p):
        specialty = content.CREATURES[c["form"]]["specialty"]
        favourites = [i["id"] for i in content.INGREDIENTS.values() if i["kind"] == specialty]
        for _ in range(per_helper):
            found.append(r.choice(favourites) if favourites and r.random() < 0.5 else r.choice(local_pool))
    room = max(0, rules.BAG_CAPACITY - sum(q for i, q in p.items().items() if i in content.INGREDIENTS))
    return found[:room], int(hours)


def _quests(p: Player) -> list[dict]:
    week = clock.week_start(p.day)
    out = []
    for period, anchor, n in (("daily", p.day, rules.DAILY_QUESTS), ("weekly", week, rules.WEEKLY_QUESTS)):
        pool = [q for q in content.QUESTS.values() if q["period"] == period]
        for q in rules.rng(p.id, period, anchor).sample(pool, n):
            key = f"quest:{anchor}:{q['id']}"
            out.append({
                "id": q["id"], "progress": min(q["target"], p.count(q["kind"], anchor)),
                "claimed": p.has_event(key), "key": key,
            })
    return out


def weekly_request(p: Player) -> str:
    """The kind of dish the camp fancies this week."""
    return rules.rng(p.id, "request", clock.week_start(p.day)).choice(content.REQUESTS)


def _goals(p: Player) -> tuple[dict, dict]:
    """The week's camp energy and the album, each with its gifts. Gifts not
    collected last week stay available for one more."""
    week = clock.week_start(p.day)
    last = clock.week_start(clock.shift(week, -1))
    days = {r["day"]: int(r["xp"]) * rules.ENERGY_PER_XP for r in p.all(
        "SELECT day, SUM(xp) AS xp FROM game_events WHERE user_id = ? AND day >= ? GROUP BY day", last)}
    paid = {r["key"] for r in p.all("SELECT key FROM game_events WHERE user_id = ? AND kind = 'gift'")}

    def track(prefix, value, steps):
        return [{"key": f"{prefix}:{need}", "need": need, "coins": coins, "reached": value >= need,
                 "claimed": f"{prefix}:{need}" in paid} for need, coins in steps]

    energy = sum(v for d, v in days.items() if d >= week)
    before = sum(v for d, v in days.items() if d < week)
    seen = len(p.unlocked("behavior"))
    camp = {
        "start": week, "energy": energy, "request": weekly_request(p),
        "days": [days.get(clock.shift(week, i), 0) for i in range(7)],
        "gifts": track(f"camp:{week}", energy, rules.CAMP_RANKS),
        "late": [g for g in track(f"camp:{last}", before, rules.CAMP_RANKS) if g["reached"] and not g["claimed"]],
    }
    return camp, {"seen": seen, "total": content.MOMENTS, "gifts": track("album", seen, rules.ALBUM_GOALS)}


def collect_gifts(p: Player) -> dict:
    """Pay every gift that has been reached and not collected yet."""
    camp, album = _goals(p)
    coins = 0
    for g in camp["late"] + camp["gifts"] + album["gifts"]:
        if g["reached"] and not g["claimed"]:
            coins += p.record(g["key"], "gift", coins=g["coins"])["coins"]
    return {"xp": 0, "coins": coins}


def _achievements(p: Player) -> list[dict]:
    out = []
    for a in content.ACHIEVEMENTS.values():
        if a["source"] == "level":
            n = p.level
        elif a["source"] == "unlock":
            n = p.one("SELECT COUNT(*) AS n FROM game_unlocks WHERE user_id = ? AND kind = ?", a["ref"])["n"]
        else:
            n = p.one("SELECT COUNT(*) AS n FROM game_events WHERE user_id = ? AND kind = ?", a["ref"])["n"]
        out.append({"id": a["id"], "progress": min(n, a["target"]), "done": n >= a["target"]})
    return out


def _creature_dict(p: Player, c) -> dict:
    species = content.CREATURES[c["form"]]
    level = rules.friendship_level(c["friendship"])
    nxt = rules.FRIENDSHIP_LEVELS[level] if level < len(rules.FRIENDSHIP_LEVELS) else None
    items = p.items()
    return {
        "id": c["id"], "form": c["form"], "look": c["look"], "aurora": bool(c["aurora"]),
        "nickname": c["nickname"], "friendship": c["friendship"], "friendship_level": level,
        "friendship_next": nxt, "friendship_floor": rules.FRIENDSHIP_LEVELS[level - 1],
        "favorite": bool(c["favorite"]), "accessory": c["accessory"], "team_slot": c["team_slot"],
        "met_at": c["met_at"],
        "evolutions": [
            {**e, "ready": level >= e["friendship"] and p.level >= e["level"] and items.get(e["item"], 0) > 0}
            for e in species["evolves"]
        ],
    }


def state(p: Player) -> dict:
    level = p.level
    discovered = p.unlocked("dex")
    habitats = p.unlocked("habitat")
    found, hours = _harvest(p)
    weather = content.HABITATS[p.row["habitat"]]["weather"]
    week, album = _goals(p)
    return {
        "started": True, "day": p.day, "level": level, "xp": p.row["xp"],
        "level_floor": rules.xp_for_level(level), "level_next": rules.xp_for_level(level + 1),
        "coins": p.row["coins"], "habitat": p.row["habitat"], "companion": p.row["companion"],
        "weather": rules.rng(p.row["habitat"], p.day).choice(weather),
        "creatures": [_creature_dict(p, c) for c in p.creatures()],
        "items": p.items(), "bag_capacity": rules.BAG_CAPACITY,
        "dex": discovered, "auroras": p.unlocked("variant"), "behaviors": p.unlocked("behavior"),
        "recipes": p.unlocked("recipe"), "decorations": p.unlocked("decor"), "accessories": p.unlocked("accessory"),
        "habitats": [
            {"id": h["id"], "visited": h["id"] in habitats, "available": _can_enter(level, len(discovered), h)}
            for h in content.HABITATS.values()
        ],
        "placed": [
            {"habitat": r["habitat"], "slot": r["slot"], "item": r["item"]}
            for r in p.all("SELECT habitat, slot, item FROM game_decor WHERE user_id = ? ORDER BY habitat, slot")
        ],
        "visitor": next_visit(p), "gather": {"ready": len(found), "hours": hours, "max_hours": rules.GATHER_MAX_HOURS},
        "quests": _quests(p), "achievements": _achievements(p),
        "week": week, "album": album,
    }


# ---------- creatures ----------

def pet(p: Player, cid: str) -> dict:
    form = p.creature(cid)["form"]
    times = p.count("pet", p.day, ref=cid)
    if times >= rules.PETS_PER_CREATURE_PER_DAY:
        return {"xp": 0, "coins": 0, "friendship": 0}  # still happy to see you
    gained = p.reward(f"pet:{p.day}:{cid}:{times}", "pet", cid)
    if times == 0:  # the day's first hello catches it in the middle of something
        moment = rules.rng(p.id, "moment", p.day, cid).choice(content.CREATURES[form]["behaviors"])
        if p.unlock("behavior", f"{form}:{moment}"):
            gained["moment"] = moment
    return {**gained, "friendship": rules.FRIENDSHIP["pet"], "friendship_up": p.befriend(cid, rules.FRIENDSHIP["pet"])}


def treat(p: Player, cid: str, item: str) -> dict:
    """Hand over one ingredient. A full friend keeps the fruit in your bag."""
    species = content.CREATURES[p.creature(cid)["form"]]
    if item not in content.INGREDIENTS:
        _fail(404, "Ingredient not found")
    n = p.count("treat", p.day, ref=cid)
    if n >= rules.TREATS_PER_CREATURE_PER_DAY:
        return {"xp": 0, "coins": 0, "full": True}
    p.take(item, 1)
    loved = item == species["loves"]
    points = rules.FRIENDSHIP["treat_loved" if loved else "treat"]
    return {**p.reward(f"treat:{p.day}:{cid}:{n}", "treat", cid), "loved": loved, "friendship": points,
            "friendship_up": p.befriend(cid, points)}


def customise(p: Player, cid: str, changes: dict):
    row = p.creature(cid)
    if changes.get("accessory") and changes["accessory"] not in p.unlocked("accessory"):
        _fail(409, "You don't own that accessory yet")
    if "look" in changes:
        line = {cid, row["form"], *_forms_reached(p, cid)}
        if changes["look"] not in line:
            _fail(409, "This friend has not taken that form")
    if changes.get("aurora") and row["id"] not in p.unlocked("variant"):
        _fail(409, "You haven't met its aurora colours yet")
    for field, value in changes.items():
        p.run(f"UPDATE game_creatures SET {field} = ? WHERE user_id = ? AND id = ?",
              int(value) if isinstance(value, bool) else value, p.id, cid)


def _forms_reached(p: Player, cid: str) -> list[str]:
    rows = p.all("SELECT ref FROM game_events WHERE user_id = ? AND kind = 'evolve'")
    pairs = [r["ref"].split(">") for r in rows]
    return [to for who, to in pairs if who == cid]


def set_team(p: Player, ids: list[str]):
    """First is the companion on the hill, the rest are helpers."""
    if len(set(ids)) != len(ids):
        _fail(422, "Each friend can only be in the team once")
    known = {c["id"] for c in p.creatures()}
    if not set(ids) <= known:
        _fail(404, "Creature not found")
    p.run("UPDATE game_creatures SET team_slot = NULL WHERE user_id = ?", p.id)
    for slot, cid in enumerate(ids):
        p.run("UPDATE game_creatures SET team_slot = ? WHERE user_id = ? AND id = ?", slot, p.id, cid)
    p.run("UPDATE game_players SET companion = ? WHERE user_id = ?", ids[0], p.id)


def evolve(p: Player, cid: str, to: str) -> dict:
    row = p.creature(cid)
    if to in _forms_reached(p, cid):
        return {"xp": 0, "coins": 0, "repeat": True, "from": row["form"], "to": to}
    option = next((e for e in content.CREATURES[row["form"]]["evolves"] if e["to"] == to), None)
    if option is None:
        _fail(422, "That is not one of its paths")
    if rules.friendship_level(row["friendship"]) < option["friendship"] or p.level < option["level"]:
        _fail(409, "Not ready yet")
    p.take(option["item"], 1)
    p.run("UPDATE game_creatures SET form = ?, look = ? WHERE user_id = ? AND id = ?", to, to, p.id, cid)
    p.unlock("dex", to)
    return {**p.reward(f"evolve:{cid}:{to}", "evolve", f"{cid}>{to}"), "from": row["form"], "to": to}


# ---------- exploring ----------

def greet(p: Player, key: str) -> dict:
    if p.has_event(key):
        return {"xp": 0, "coins": 0, "repeat": True}
    visit = next_visit(p)
    if visit is None or visit["key"] != key:
        _fail(409, "That visitor has already moved on")
    cid = visit["creature"]
    team = {c["team_slot"] for c in p.creatures()}
    if visit["is_new"]:
        free = next((s for s in range(1, rules.HELPERS + 1) if s not in team), None)
        p.meet(cid, slot=free)
    out = p.reward(key, "visit", cid, rate="visit_new" if visit["is_new"] else "visit_known")
    out["friendship_up"] = p.befriend(cid, rules.FRIENDSHIP["visit"])
    out["new_behavior"] = p.unlock("behavior", f"{cid}:{visit['behavior']}")
    if visit["aurora"] and p.unlock("variant", cid):
        p.run("UPDATE game_creatures SET aurora = 1 WHERE user_id = ? AND id = ?", p.id, cid)
        out["new_aurora"] = True
    gift = rules.rng(p.id, key, "gift").choice(content.HABITATS[p.row["habitat"]]["ingredients"])
    p.give(gift, 2)
    return {**out, **{k: visit[k] for k in ("creature", "behavior", "aurora", "is_new")}, "items": {gift: 2}}


def gather(p: Player) -> dict:
    found, _ = _harvest(p)
    if not found:
        return {"xp": 0, "coins": 0, "items": {}}
    stamp = p.row["last_gather"]
    tally: dict[str, int] = {}
    for item in found:
        tally[item] = tally.get(item, 0) + 1
    for item, qty in tally.items():
        p.give(item, qty)
    p.run("UPDATE game_players SET last_gather = ? WHERE user_id = ?", clock.iso(clock.now()), p.id)
    return {**p.reward(f"gather:{stamp}", "gather"), "items": tally}


def _can_enter(level: int, discoveries: int, habitat: dict) -> bool:
    need = habitat["unlock"]
    return level >= need["level"] and discoveries >= need["discoveries"]


def travel(p: Player, habitat_id: str) -> dict:
    habitat = content.HABITATS.get(habitat_id) or _fail(404, "Habitat not found")
    if not _can_enter(p.level, len(p.unlocked("dex")), habitat):
        _fail(409, "The path there is not open yet")
    if habitat_id == p.row["habitat"]:
        return {"xp": 0, "coins": 0, "repeat": True}
    p.run("UPDATE game_players SET habitat = ? WHERE user_id = ?", habitat_id, p.id)
    p.refresh()
    if p.unlock("habitat", habitat_id):
        return {**p.reward(f"travel:first:{habitat_id}", "travel", habitat_id, rate="travel_new"), "is_new": True}
    return p.record(f"travel:{p.day}:{habitat_id}", "travel", habitat_id)


# ---------- cooking ----------

def cook(p: Player, recipe_id: str, cid: str, request_id: str) -> dict:
    recipe = content.RECIPES.get(recipe_id) or _fail(404, "Recipe not found")
    key = f"cook:{request_id}"
    if p.has_event(key):
        return {"xp": 0, "coins": 0, "repeat": True, "recipe": recipe_id}
    if p.level < recipe["level"]:
        _fail(409, "You'll learn this recipe later")
    p.creature(cid)
    for item, qty in recipe["ingredients"].items():
        p.take(item, qty)
    is_new = p.unlock("recipe", recipe_id)
    served = p.one(
        "SELECT COUNT(*) AS n FROM game_events WHERE user_id = ? AND kind = 'cook' AND day = ? AND ref LIKE ?",
        p.day, f"%>{cid}",
    )["n"]
    asked = recipe["course"] == weekly_request(p)
    out = p.reward(key, "cook", f"{recipe_id}>{cid}", rate="cook_new" if is_new else "cook_request" if asked else "cook")
    points = rules.FRIENDSHIP["cook"] if served < rules.MEALS_SERVED_PER_CREATURE_PER_DAY else 0
    return {**out, "recipe": recipe_id, "is_new": is_new, "asked": asked, "friendship": points, "friendship_up": p.befriend(cid, points)}


def dish_for(name: str) -> str:
    """The camp dish that best echoes a real food's name."""
    text = f" {name.lower()} "
    best = max(content.RECIPES.values(), key=lambda r: max((len(k) for k in r["keywords"] if k in text), default=0))
    return best["id"] if any(k in text for k in best["keywords"]) else "garden_soup"


def share_meal(p: Player, entry_id: int, cid: str) -> dict:
    """Show a logged meal to a friend. Only its name is read."""
    entry = p.one(
        "SELECT f.name FROM entries e JOIN foods f ON f.id = e.food_id WHERE e.user_id = ? AND e.id = ?", entry_id
    ) or _fail(404, "Entry not found")
    p.creature(cid)
    paid = p.count("share_meal", p.day) < rules.DAILY_CAPS["share_meal"]
    out = p.reward(f"share:{entry_id}", "share_meal", cid)
    points = rules.FRIENDSHIP["share_meal"] if paid and not out["repeat"] else 0
    return {**out, "recipe": dish_for(entry["name"]), "friendship": points, "friendship_up": p.befriend(cid, points)}


# ---------- shop and decorating ----------

def buy(p: Player, item_id: str, request_id: str) -> dict:
    kind, entry = next(
        ((k, table[item_id]) for k, table in
         (("decor", content.DECORATIONS), ("accessory", content.ACCESSORIES), ("item", content.ITEMS)) if item_id in table),
        (None, None),
    )
    if entry is None:
        _fail(404, "Item not found")
    key = f"buy:{item_id}" if kind != "item" else f"buy:{request_id}"
    if p.has_event(key):
        return {"xp": 0, "coins": 0, "repeat": True}
    if p.level < entry["level"]:
        _fail(409, "Available at a higher adventure level")
    out = p.record(key, "buy", item_id, coins=-entry["price"])
    if kind == "item":
        p.give(item_id, 1)
    else:
        p.unlock(kind, item_id)
    return out


def decorate(p: Player, slot: int, item_id: str | None) -> dict:
    habitat = p.row["habitat"]
    if not 0 <= slot < content.HABITATS[habitat]["slots"]:
        _fail(422, "No such spot")
    if item_id is not None:
        if item_id not in p.unlocked("decor"):
            _fail(409, "You don't own that decoration yet")
        if content.DECORATIONS[item_id]["habitat"] not in (None, habitat):
            _fail(409, "That decoration belongs in another habitat")
    p.run("DELETE FROM game_decor WHERE user_id = ? AND habitat = ? AND (slot = ? OR item = ?)",
          p.id, habitat, slot, item_id or "")
    if item_id is not None:
        p.run("INSERT INTO game_decor (user_id, habitat, slot, item) VALUES (?, ?, ?, ?)", p.id, habitat, slot, item_id)
    return p.reward(f"decorate:{p.day}", "decorate")


# ---------- quests, minigames, activity ----------

def claim(p: Player, quest_id: str) -> dict:
    offered = next((q for q in _quests(p) if q["id"] == quest_id), None) or _fail(404, "Quest not found")
    quest = content.QUESTS[quest_id]
    if offered["progress"] < quest["target"]:
        _fail(409, "Not finished yet")
    return p.record(offered["key"], "quest", quest_id, quest["xp"], quest["coins"])


MINIGAMES = ("berry_catch", "garden_match", "camp_cooking")


def minigame(p: Player, game: str, score: int, request_id: str) -> dict:
    """The score is for fun only: the browser reports it, so it never
    changes what is paid."""
    key = f"minigame:{request_id}"
    if p.has_event(key):
        return {"xp": 0, "coins": 0, "repeat": True}
    paid = p.count("minigame", p.day) < rules.DAILY_CAPS["minigame"]
    out = p.reward(key, "minigame", f"{game}:{score}")
    if paid:
        item = rules.rng(p.id, key).choice(content.HABITATS[p.row["habitat"]]["ingredients"])
        p.give(item, 2)
        out["items"] = {item: 2}
    return out


def activity(p: Player, kind: str) -> dict:
    return p.reward(f"{kind}:{p.day}", kind)


def meal_logged(p: Player):
    n = p.count("meal_logged", p.day)
    if n < rules.DAILY_CAPS["meal_logged"]:
        p.reward(f"meal:{p.day}:{n}", "meal_logged")


