import logging
from collections import defaultdict, deque
from datetime import datetime, timezone
from time import time

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.logging_config import POLICY_VERSION, audit
from app.models.user import User
from app.utils.security import create_access_token, get_current_user, hash_password, verify_password

log = logging.getLogger("app.auth")
router = APIRouter(prefix="/auth", tags=["auth"])
RATE_LIMITS: dict[str, deque] = defaultdict(deque)


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    mobile_number: str = Field(min_length=9, max_length=20)
    password: str = Field(min_length=8, max_length=128)
    accepted_terms: bool
    accepted_privacy: bool


class LoginRequest(BaseModel):
    mobile_number: str = Field(min_length=9, max_length=20)
    password: str = Field(min_length=1, max_length=128)


def normalize_mobile_number(value: str) -> str:
    digits = "".join(char for char in value if char.isdigit())
    if digits.startswith("27") and len(digits) == 11:
        return f"+{digits}"
    if digits.startswith("0") and len(digits) == 10:
        return f"+27{digits[1:]}"
    if len(digits) == 9:
        return f"+27{digits}"
    raise HTTPException(status_code=400, detail="Invalid mobile number format")


def enforce_rate_limit(key: str, limit: int, window_seconds: int) -> None:
    now = time()
    bucket = RATE_LIMITS[key]
    while bucket and bucket[0] <= now - window_seconds:
        bucket.popleft()
    if len(bucket) >= limit:
        audit(log, "auth.rate_limited", key=key, limit=limit, window_seconds=window_seconds)
        raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
    bucket.append(now)


def validate_password_policy(password: str) -> None:
    checks = {
        "length": len(password) >= 8,
        "upper": any(char.isupper() for char in password),
        "lower": any(char.islower() for char in password),
        "digit": any(char.isdigit() for char in password),
        "special": any(not char.isalnum() for char in password),
    }
    if not all(checks.values()):
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters and include uppercase, lowercase, number, and special character.",
        )


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "mobile_number": user.mobile_number,
        "xp": user.xp,
        "level": user.level,
        "profile_picture_unlocked": user.profile_picture_unlocked,
        "profile_avatar": user.profile_avatar,
        "number_one_weeks": user.number_one_weeks,
    }


@router.post("/register")
async def register(payload: RegisterRequest, request: Request, db: AsyncSession = Depends(get_db)) -> dict:
    request_host = request.client.host if request.client else "unknown"
    enforce_rate_limit(f"register:{request_host}", limit=5, window_seconds=60)

    username = payload.username.strip()
    mobile_number = normalize_mobile_number(payload.mobile_number)
    password = payload.password
    accepted_terms = payload.accepted_terms
    accepted_privacy = payload.accepted_privacy

    if len(username) < 3:
        raise HTTPException(status_code=400, detail="Username must be at least 3 characters")
    validate_password_policy(password)
    if not accepted_terms or not accepted_privacy:
        raise HTTPException(status_code=400, detail="Terms and privacy consent are required")

    existing = await db.execute(select(User).where(or_(User.username == username, User.mobile_number == mobile_number)))
    if existing.scalar_one_or_none():
        audit(log, "auth.register.conflict", username=username, mobile=mobile_number, ip=request_host)
        raise HTTPException(status_code=400, detail="A user with that username or mobile number already exists")

    consent_ts = datetime.now(timezone.utc)
    user = User(
        username=username,
        mobile_number=mobile_number,
        password_hash=hash_password(password),
        xp=0,
        level=1,
        total_games=0,
        average_accuracy=0.0,
        daily_best_score=0,
        all_time_best_score=0,
        profile_picture_unlocked=False,
        profile_avatar="👤",
        number_one_weeks=0,
        badges=[],
        champion_badges=[],
        next_badge_goal="Finish in the top 25 to unlock an avatar, then chase the weekly #1 streak badges.",
        accepted_terms=accepted_terms,
        accepted_privacy=accepted_privacy,
        terms_accepted_at=consent_ts,
        terms_version=POLICY_VERSION,
        privacy_accepted_at=consent_ts,
        privacy_version=POLICY_VERSION,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    audit(log, "auth.register.success", user_id=user.id, username=user.username, ip=request_host,
          policy_version=POLICY_VERSION)
    audit(log, "auth.consent.captured", user_id=user.id, policy_version=POLICY_VERSION,
          terms_accepted_at=consent_ts.isoformat(), privacy_accepted_at=consent_ts.isoformat())
    return {
        "access_token": create_access_token(user.id),
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.post("/login")
async def login(payload: LoginRequest, request: Request, db: AsyncSession = Depends(get_db)) -> dict:
    mobile_number = normalize_mobile_number(payload.mobile_number)
    password = payload.password
    request_host = request.client.host if request.client else "unknown"
    enforce_rate_limit(f"login:{mobile_number}:{request_host}", limit=5, window_seconds=60)

    result = await db.execute(select(User).where(User.mobile_number == mobile_number))
    user = result.scalar_one_or_none()
    if not user or not user.password_hash or not verify_password(password, user.password_hash):
        audit(log, "auth.login.failure", mobile=mobile_number, ip=request_host, reason="invalid_credentials")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid mobile number or password")

    audit(log, "auth.login.success", user_id=user.id, username=user.username, ip=request_host)
    return {
        "access_token": create_access_token(user.id),
        "token_type": "bearer",
        "user": serialize_user(user),
    }


@router.get("/me")
async def me(current_user: User = Depends(get_current_user)) -> dict:
    return serialize_user(current_user)
