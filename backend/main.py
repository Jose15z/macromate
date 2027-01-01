import logging
import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import alerts
from db import IS_POSTGRES, init_db
from routers import ai, auth_routes, diary, foods, game, ops, products, recipes, recognize, search, water, weights
from usage import DailyLimit

log = logging.getLogger("macromate")

# Interactive docs expose the full API surface; keep them for local work only
# (or opt in explicitly with ENABLE_API_DOCS=1).
_docs = not IS_POSTGRES or os.environ.get("ENABLE_API_DOCS") == "1"

app = FastAPI(
    title="MacroMate API",
    docs_url="/docs" if _docs else None,
    redoc_url=None,
    openapi_url="/openapi.json" if _docs else None,
)

_DEFAULT_ORIGINS = "http://localhost:5173,https://mcrmt.vercel.app"
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.environ.get("CORS_ORIGINS", _DEFAULT_ORIGINS).split(",")
    if o.strip()
]


@app.exception_handler(DailyLimit)
async def daily_limit(request: Request, exc: DailyLimit):
    return JSONResponse(exc.body, status_code=429, headers={"Retry-After": str(exc.hours * 3600)})


# Added before CORS so that it sits inside it: an error page without CORS
# headers reaches the browser as "no connection".
@app.middleware("http")
async def unexpected_errors(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception as exc:
        # the matched pattern, never the address itself: it can hold ids
        route = getattr(request.scope.get("route"), "path", "unknown route")
        log.exception("Unexpected error in %s %s", request.method, route)
        alerts.report_exception(exc, f"{request.method} {route}")
        return JSONResponse({"detail": "Something went wrong on our side. Try again in a moment."}, status_code=500)


app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
    max_age=600,
)

MAX_BODY_BYTES = 12 * 1024 * 1024  # photo uploads are capped at 10 MB

_SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Cache-Control": "no-store",
}


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    length = request.headers.get("content-length")
    if length and length.isdigit() and int(length) > MAX_BODY_BYTES:
        return JSONResponse({"detail": "Request body too large"}, status_code=413)

    response = await call_next(request)
    for name, value in _SECURITY_HEADERS.items():
        if request.url.path in ("/docs",) and name == "Content-Security-Policy":
            continue  # Swagger UI needs its own scripts
        response.headers.setdefault(name, value)
    return response


init_db()

app.include_router(auth_routes.router)
app.include_router(products.router)
app.include_router(foods.router)
app.include_router(diary.router)
app.include_router(recognize.router)
app.include_router(search.router)
app.include_router(weights.router)
app.include_router(water.router)
app.include_router(recipes.router)
app.include_router(ai.router)
app.include_router(game.router)
app.include_router(ops.router)


@app.get("/api/health")
def health():
    return {"ok": True}
