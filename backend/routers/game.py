from typing import Literal, Optional

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, Field

import ratelimit
from auth import get_current_user
from db import get_conn
from game import content, service
from game.store import player

router = APIRouter(prefix="/api/game", tags=["game"])

Id = Field(pattern=r"^[a-z0-9_]{1,40}$")
RequestId = Field(pattern=r"^[A-Za-z0-9-]{8,64}$")


def current(user: dict = Depends(get_current_user), tz: int = Query(default=0, ge=-720, le=840)) -> tuple[int, int]:
    """(user id, minutes east of UTC). The offset only decides which local
    day it is; the time itself always comes from the server."""
    ratelimit.hit(f"game:{user['id']}", limit=240, window=60)
    return user["id"], tz


def act(who, action, *args) -> dict:
    """Run one action and return its result with the fresh state."""
    with player(*who) as p:
        result = action(p, *args)
        return {"result": result or {}, "state": service.state(p)}


class Start(BaseModel):
    starter: str = Id
    nickname: str = Field(default="", max_length=24)


class CreaturePatch(BaseModel):
    nickname: Optional[str] = Field(default=None, max_length=24)
    favorite: Optional[bool] = None
    accessory: Optional[str] = Field(default=None, max_length=40)
    look: Optional[str] = Field(default=None, max_length=40)
    aurora: Optional[bool] = None


class Team(BaseModel):
    ids: list[str] = Field(min_length=1, max_length=6)


class Treat(BaseModel):
    item: str = Id


class Evolve(BaseModel):
    to: str = Id


class Greet(BaseModel):
    key: str = Field(pattern=r"^visit:\d{4}-\d{2}-\d{2}:\d$")


class Travel(BaseModel):
    habitat: str = Id


class Cook(BaseModel):
    recipe: str = Id
    creature: str = Id
    request_id: str = RequestId


class ShareMeal(BaseModel):
    entry_id: int
    creature: str = Id


class Buy(BaseModel):
    item: str = Id
    request_id: str = RequestId


class Decorate(BaseModel):
    slot: int = Field(ge=0, le=20)
    item: Optional[str] = Field(default=None, max_length=40)


class Minigame(BaseModel):
    game: Literal["berry_catch", "garden_match", "camp_cooking"]
    score: int = Field(ge=0, le=100_000)
    request_id: str = RequestId


class Activity(BaseModel):
    kind: Literal["view_diary", "view_report", "read_label"]


@router.get("/catalog")
def get_catalog(response: Response):
    """Static content; the same for everyone, so browsers may cache it."""
    response.headers["Cache-Control"] = "public, max-age=300"
    return content.catalog()


@router.get("/state")
def get_state(who=Depends(current)):
    conn = get_conn()
    try:
        exists = conn.execute("SELECT 1 AS x FROM game_players WHERE user_id = ?", (who[0],)).fetchone()
    finally:
        conn.close()
    if not exists:
        return {"started": False}
    with player(*who) as p:
        return service.state(p)


@router.post("/start")
def start(body: Start, who=Depends(current)):
    service.start(who[0], body.starter, body.nickname.strip(), who[1])
    return act(who, lambda p: {})


@router.delete("")
def reset(who=Depends(current)):
    """Forget the whole adventure. Nutrition data is not touched."""
    conn = get_conn()
    try:
        for table in ("events", "decor", "unlocks", "items", "creatures", "players"):
            conn.execute(f"DELETE FROM game_{table} WHERE user_id = ?", (who[0],))
        conn.commit()
    finally:
        conn.close()
    return {"started": False}


@router.post("/creatures/{cid}/pet")
def pet(cid: str, who=Depends(current)):
    return act(who, service.pet, cid)


@router.post("/creatures/{cid}/treat")
def treat(cid: str, body: Treat, who=Depends(current)):
    return act(who, service.treat, cid, body.item)


@router.post("/gifts")
def gifts(who=Depends(current)):
    return act(who, service.collect_gifts)


@router.patch("/creatures/{cid}")
def customise(cid: str, body: CreaturePatch, who=Depends(current)):
    changes = {k: v for k, v in body.model_dump().items() if v is not None}
    return act(who, service.customise, cid, changes)


@router.post("/creatures/{cid}/evolve")
def evolve(cid: str, body: Evolve, who=Depends(current)):
    return act(who, service.evolve, cid, body.to)


@router.put("/team")
def team(body: Team, who=Depends(current)):
    return act(who, service.set_team, body.ids)


@router.post("/greet")
def greet(body: Greet, who=Depends(current)):
    return act(who, service.greet, body.key)


@router.post("/gather")
def gather(who=Depends(current)):
    return act(who, service.gather)


@router.post("/travel")
def travel(body: Travel, who=Depends(current)):
    return act(who, service.travel, body.habitat)


@router.post("/cook")
def cook(body: Cook, who=Depends(current)):
    return act(who, service.cook, body.recipe, body.creature, body.request_id)


@router.post("/share-meal")
def share_meal(body: ShareMeal, who=Depends(current)):
    return act(who, service.share_meal, body.entry_id, body.creature)


@router.post("/buy")
def buy(body: Buy, who=Depends(current)):
    return act(who, service.buy, body.item, body.request_id)


@router.put("/decor")
def decorate(body: Decorate, who=Depends(current)):
    return act(who, service.decorate, body.slot, body.item)


@router.post("/quests/{quest_id}/claim")
def claim(quest_id: str, who=Depends(current)):
    return act(who, service.claim, quest_id)


@router.post("/minigame")
def minigame(body: Minigame, who=Depends(current)):
    return act(who, service.minigame, body.game, body.score, body.request_id)


@router.post("/activity")
def activity(body: Activity, who=Depends(current)):
    return act(who, service.activity, body.kind)
