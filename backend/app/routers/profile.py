from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.score_history import ScoreHistory
from app.models.user import User
from app.utils.security import get_current_user

router = APIRouter(prefix="/profile", tags=["profile"])


def serialize_profile(user: User) -> dict:
    return {
        "username": user.username,
        "level": user.level,
        "xp": user.xp,
        "total_games": user.total_games,
        "average_accuracy": user.average_accuracy,
        "badges": user.badges or [],
        "profile_picture_unlocked": user.profile_picture_unlocked,
        "profile_avatar": user.profile_avatar,
        "number_one_weeks": user.number_one_weeks,
        "champion_badges": user.champion_badges or [],
        "next_badge_goal": user.next_badge_goal,
    }


@router.get("/me/history")
async def my_history(limit: int = 10, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    result = await db.execute(
        select(ScoreHistory)
        .where(ScoreHistory.user_id == current_user.id)
        .order_by(desc(ScoreHistory.created_at))
        .limit(limit)
    )
    items = result.scalars().all()
    return {
        "items": [
            {
                "id": item.id,
                "operation": item.operation,
                "difficulty": item.difficulty,
                "score": item.score,
                "accuracy": item.accuracy,
                "rank": item.rank,
            }
            for item in items
        ],
        "limit": limit,
    }


@router.get("/{username}")
async def public_profile(username: str, db: AsyncSession = Depends(get_db)) -> dict:
    result = await db.execute(select(User).where(User.username == username))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Profile not found")
    return serialize_profile(user)
