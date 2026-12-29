"""Local load test: python benchmarks/load_test.py URL [--seconds 12]

Each virtual user opens the camp, reads the day, logs food, pets a creature
and now and then sends a photo, with about a second between actions. Refuses
any host that is not this machine. Results describe this machine only.
"""

import argparse
import asyncio
import json
import random
import time
from collections import defaultdict
from datetime import date
from urllib.parse import urlparse

import httpx

JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00" + b"\x00" * 2048
FOOD = {"name": "Rice", "kcal_100g": 130, "protein_100g": 2.7, "carbs_100g": 28, "fat_100g": 0.3}
ACTIONS = [("state", 5), ("day", 5), ("summary", 2), ("log", 3), ("pet", 2), ("photo", 1)]


async def account(client, i, run):
    r = await client.post("/api/auth/register", json={"email": f"load-{run}-{i}@example.com", "password": "load-test-only"})
    r.raise_for_status()
    headers = {"Authorization": f"Bearer {r.json()['token']}"}
    (await client.post("/api/game/start?tz=0", json={"starter": "mosslet", "nickname": ""}, headers=headers)).raise_for_status()
    state = (await client.get("/api/game/state?tz=0", headers=headers)).json()
    return headers, state["creatures"][0]["id"]


async def act(client, name, headers, creature):
    today = date.today().isoformat()
    match name:
        case "state":
            return await client.get("/api/game/state?tz=0", headers=headers)
        case "day":
            return await client.get(f"/api/diary/{today}", headers=headers)
        case "summary":
            return await client.get(f"/api/diary/summary?start={today}&end={today}", headers=headers)
        case "log":
            return await client.post("/api/diary/entries", headers=headers, json={"date": today, "meal_type": "lunch", "grams": 150, "food": FOOD})
        case "pet":
            return await client.post(f"/api/game/creatures/{creature}/pet?tz=0", headers=headers)
        case "photo":
            return await client.post("/api/recognize", headers=headers, files={"image": ("p.jpg", JPEG, "image/jpeg")})


async def user(client, who, until, times, errors, rng):
    names, weights = zip(*ACTIONS)
    await asyncio.sleep(rng.random())
    while time.perf_counter() < until:
        name = rng.choices(names, weights)[0]
        start = time.perf_counter()
        try:
            r = await act(client, name, *who)
            if r.status_code >= 400:
                errors[f"{name} {r.status_code}"] += 1
        except httpx.HTTPError as e:
            errors[f"{name} {type(e).__name__}"] += 1
        times[name].append((time.perf_counter() - start) * 1000)
        await asyncio.sleep(rng.uniform(0.5, 1.5))


def pct(values, q):
    values = sorted(values)
    return round(values[min(len(values) - 1, int(len(values) * q))], 1)


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url")
    ap.add_argument("--seconds", type=float, default=12)
    ap.add_argument("--users", type=int, nargs="+", default=[1, 10, 50, 100])
    a = ap.parse_args()
    if urlparse(a.url).hostname not in {"localhost", "127.0.0.1"}:
        raise SystemExit("Only a server on this machine may be load tested")
    run, out = int(time.time()), []
    limits = httpx.Limits(max_connections=200)
    async with httpx.AsyncClient(base_url=a.url, timeout=30, limits=limits) as client:
        people = []
        for i in range(max(a.users)):  # sign-ups hash passwords on purpose slowly: not part of the measure
            people.append(await account(client, i, run))
        for n in a.users:
            times, errors = defaultdict(list), defaultdict(int)
            until = time.perf_counter() + a.seconds
            await asyncio.gather(*(user(client, people[i], until, times, errors, random.Random(i)) for i in range(n)))
            quick = [t for k, v in times.items() if k != "photo" for t in v]
            row = {"users": n, "requests": sum(map(len, times.values())), "errors": dict(errors),
                   "p50_ms": pct(quick, 0.5), "p95_ms": pct(quick, 0.95), "p99_ms": pct(quick, 0.99),
                   "p95_by_action": {k: pct(v, 0.95) for k, v in sorted(times.items())}}
            out.append(row)
            print(json.dumps(row), flush=True)


asyncio.run(main())
