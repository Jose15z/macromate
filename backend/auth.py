import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from db import get_conn

TOKEN_TTL_DAYS = 30
# OWASP 2023 guidance for PBKDF2-HMAC-SHA256. Hashes made with the old
# 200k setting ("salt$digest" format) still verify and are upgraded on login.
PBKDF2_ITERATIONS = 600_000
_LEGACY_ITERATIONS = 200_000
_SCHEME = "pbkdf2_sha256"

_bearer = HTTPBearer(auto_error=False)


def _utc_now():
    return datetime.now(timezone.utc)


def _iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%S")


def _pbkdf2(password: str, salt: str, iterations: int) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode(), salt.encode(), iterations
    ).hex()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = _pbkdf2(password, salt, PBKDF2_ITERATIONS)
    return f"{_SCHEME}${PBKDF2_ITERATIONS}${salt}${digest}"


def _parse(stored: str):
    parts = stored.split("$")
    if len(parts) == 4 and parts[0] == _SCHEME:
        return int(parts[1]), parts[2], parts[3]
    if len(parts) == 2:  # legacy format
        return _LEGACY_ITERATIONS, parts[0], parts[1]
    raise ValueError("unknown hash format")


def verify_password(password: str, stored: str) -> bool:
    try:
        iterations, salt, digest = _parse(stored)
    except ValueError:
        return False
    return hmac.compare_digest(_pbkdf2(password, salt, iterations), digest)


def needs_rehash(stored: str) -> bool:
    try:
        return _parse(stored)[0] < PBKDF2_ITERATIONS
    except ValueError:
        return True


# Verified against when the email is unknown, so a failed login costs the
# same time whether or not the account exists (no timing enumeration).
_DUMMY_HASH = hash_password(secrets.token_hex(16))


def burn_password_check(password: str):
    verify_password(password, _DUMMY_HASH)


def hash_token(token: str) -> str:
    """Tokens are stored as SHA-256 digests so a database leak does not hand
    out live sessions or reset links. Tokens carry 256 bits of entropy, so a
    plain (unsalted) hash is sufficient."""
    return hashlib.sha256(token.encode()).hexdigest()


def create_token(conn, user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    expires_at = _iso(_utc_now() + timedelta(days=TOKEN_TTL_DAYS))
    # opportunistic cleanup of this user's expired sessions
    conn.execute(
        "DELETE FROM auth_tokens WHERE user_id = ? AND expires_at <= ?",
        (user_id, _iso(_utc_now())),
    )
    conn.execute(
        "INSERT INTO auth_tokens (token, user_id, expires_at) VALUES (?, ?, ?)",
        (hash_token(token), user_id, expires_at),
    )
    return token


def revoke_token(conn, token: str):
    conn.execute("DELETE FROM auth_tokens WHERE token = ?", (hash_token(token),))


def get_bearer_token(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> str:
    if creds is None or not creds.credentials:
        raise HTTPException(
            status_code=401,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return creds.credentials


def get_current_user(token: str = Depends(get_bearer_token)) -> dict:
    conn = get_conn()
    try:
        row = conn.execute(
            """
            SELECT u.id, u.email
            FROM auth_tokens t
            JOIN users u ON u.id = t.user_id
            WHERE t.token = ? AND t.expires_at > ?
            """,
            (hash_token(token), _iso(_utc_now())),
        ).fetchone()
    finally:
        conn.close()

    if row is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return {"id": row["id"], "email": row["email"]}
