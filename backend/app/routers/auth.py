from fastapi import APIRouter, HTTPException

from app.utils.security import create_access_token

router = APIRouter(prefix="/auth", tags=["auth"])


def normalize_mobile_number(value: str) -> str:
    digits = "".join(char for char in value if char.isdigit())
    if digits.startswith("27") and len(digits) == 11:
        return f"+{digits}"
    if digits.startswith("0") and len(digits) == 10:
        return f"+27{digits[1:]}"
    if len(digits) == 9:
        return f"+27{digits}"
    raise HTTPException(status_code=400, detail="Invalid mobile number format")


@router.post("/register")
async def register(payload: dict) -> dict:
    username = (payload.get("username") or "").strip()
    mobile_number = normalize_mobile_number(payload.get("mobile_number", ""))
    password = payload.get("password", "")
    accepted_terms = bool(payload.get("accepted_terms"))
    accepted_privacy = bool(payload.get("accepted_privacy"))

    if len(username) < 3:
        raise HTTPException(status_code=400, detail="Username must be at least 3 characters")
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    if not accepted_terms or not accepted_privacy:
        raise HTTPException(status_code=400, detail="Terms and privacy consent are required")

    return {
        "access_token": create_access_token("dev-user-id"),
        "token_type": "bearer",
        "user": {
            "id": "dev-user-id",
            "username": username,
            "mobile_number": mobile_number,
            "xp": 0,
            "level": 1,
        },
    }


@router.post("/login")
async def login(payload: dict) -> dict:
    mobile_number = normalize_mobile_number(payload.get("mobile_number", "0712345678"))
    return {
        "access_token": create_access_token("dev-user-id"),
        "token_type": "bearer",
        "user": {
            "id": "dev-user-id",
            "username": "demo",
            "mobile_number": mobile_number,
            "xp": 42,
            "level": 3,
        },
    }


@router.get("/me")
async def me() -> dict:
    return {"id": "dev-user-id", "username": "demo", "mobile_number": "+27712345678", "xp": 42, "level": 3}
