"""The one place nutrition code touches the game."""

import logging

from fastapi import HTTPException

from game import service
from game.store import player

log = logging.getLogger("macromate.game")


def meal_logged(user_id: int):
    """Tell the camp a meal was noted. Receives no food data, and can never
    make logging fail: the diary entry is already committed."""
    try:
        with player(user_id) as p:
            service.meal_logged(p)
    except HTTPException:
        pass  # this person has not started the game
    except Exception:
        log.exception("game hook failed")
