"""Every tunable number in the game, in one place.

Hard rule: nothing here may depend on calories, macros, goals, weight or
water volume. Logging a meal pays the same whether it was a salad, a feast
or a snack, and stops paying after a few so nobody logs for coins.
"""

import hashlib
import random

MAX_LEVEL = 50

# Fixed rewards: (xp, coins)
REWARDS = {
    "start": (0, 60), "meal_logged": (10, 5), "pet": (2, 0), "gather": (5, 0),
    "visit_new": (25, 20), "visit_known": (8, 6), "cook_new": (20, 15), "cook": (6, 3),
    "cook_request": (12, 6), "treat": (1, 0),
    "travel_new": (30, 25), "evolve": (40, 0), "minigame": (6, 5), "decorate": (3, 0),
    "view_diary": (3, 0), "view_report": (5, 0), "read_label": (5, 2), "share_meal": (4, 0),
}
# How many times a day each repeatable action pays. The action itself is
# never blocked; only the reward stops.
DAILY_CAPS = {
    "meal_logged": 3, "pet": 10, "cook": 5, "minigame": 4, "decorate": 1, "share_meal": 3,
}
FRIENDSHIP = {"pet": 2, "visit": 8, "cook": 10, "share_meal": 6, "minigame": 0, "treat": 1, "treat_loved": 4}
PETS_PER_CREATURE_PER_DAY = 3
MEALS_SERVED_PER_CREATURE_PER_DAY = 3
TREATS_PER_CREATURE_PER_DAY = 3
FRIENDSHIP_LEVELS = [0, 15, 45, 100, 200]  # stranger, curious, friendly, companion, best friend
FRIENDSHIP_MAX = 300

HELPERS = 5
BAG_CAPACITY = 150
GATHER_HOURS_PER_ITEM = 2
GATHER_MAX_HOURS = 12  # nothing is gained by opening the app more often
VISIT_WINDOWS = [5, 12, 18]  # local hour each of the day's three visitors arrives

# Published odds (also shown in the Matepedia).
AURORA_ODDS = 1 / 25
RARITY_WEIGHT = {"common": 50, "uncommon": 30, "rare": 14, "legendary": 6}
UNDISCOVERED_BOOST = 3  # new faces are three times likelier than repeats

# Camp energy is this week's XP times ten, so it inherits every cap above.
# It starts fresh on Monday; nothing already earned is taken away.
ENERGY_PER_XP = 10
CAMP_RANKS = [(500, 10), (1500, 15), (3500, 20), (6000, 30), (9000, 40)]  # (energy, acorns)
ALBUM_GOALS = [(3, 10), (8, 15), (15, 25), (25, 40), (40, 60)]  # (moments seen, acorns)

DAILY_QUESTS = 3
WEEKLY_QUESTS = 2


def xp_for_level(level: int) -> int:
    """Total XP needed to reach `level`. Gentle: 60, 150, 270, 420..."""
    n = max(0, level - 1)
    return 60 * n + 15 * n * (n - 1)


def level_for_xp(xp: int) -> int:
    level = 1
    while level < MAX_LEVEL and xp >= xp_for_level(level + 1):
        level += 1
    return level


def friendship_level(points: int) -> int:
    return sum(points >= need for need in FRIENDSHIP_LEVELS)


def rng(*parts) -> random.Random:
    """Reproducible randomness: the same player, day and event always roll
    the same result, so reloading cannot fish for a better one."""
    digest = hashlib.sha256(":".join(map(str, parts)).encode()).digest()
    return random.Random(int.from_bytes(digest[:8], "big"))
