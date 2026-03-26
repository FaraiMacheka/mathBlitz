from fastapi import APIRouter

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("/{username}")
async def public_profile(username: str) -> dict:
    return {
        "username": username,
        "level": 12,
        "xp": 2340,
        "total_games": 48,
        "average_accuracy": 0.91,
        "badges": ["speedster", "streak-10", "blitz-winner"],
        "profile_picture_unlocked": True,
        "profile_avatar": "🐉",
        "number_one_weeks": 3,
        "champion_badges": ["🥉 Week 1 Champion", "🥈 Week 2 Champion", "🥇 Week 3 Champion"],
        "next_badge_goal": "Stay #1 for a fourth straight week to unlock the Week 4 champion badge.",
    }


@router.get("/me/history")
async def my_history(limit: int = 10) -> dict:
    sample = [
        {"id": "session-a1", "operation": "mixed", "difficulty": "medium", "score": 180, "accuracy": 0.9, "rank": 3},
        {"id": "session-b2", "operation": "mul", "difficulty": "hard", "score": 240, "accuracy": 0.94, "rank": 2},
        {"id": "session-c3", "operation": "div", "difficulty": "easy", "score": 120, "accuracy": 0.88, "rank": 4},
    ]
    return {"items": sample[:limit], "limit": limit}
