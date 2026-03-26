from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.utils.security import get_current_user

router = APIRouter(prefix="/leaderboard", tags=["leaderboard"])


def serialize_leaderboard_user(user: User, rank: int, score_field: str) -> dict:
    score = getattr(user, score_field)
    return {
        "username": user.username,
        "score": score,
        "rank": rank,
        "avatar": user.profile_avatar,
        "profile_picture_unlocked": user.profile_picture_unlocked,
        "number_one_weeks": user.number_one_weeks,
        "weekly_badges": user.champion_badges or [],
    }


@router.get("/daily")
async def daily_leaderboard(db: AsyncSession = Depends(get_db)) -> dict:
    result = await db.execute(select(User).order_by(desc(User.daily_best_score), User.username).limit(25))
    users = result.scalars().all()
    return {
        "items": [serialize_leaderboard_user(user, index + 1, "daily_best_score") for index, user in enumerate(users)],
        "incentives": {
            "top_25_profile_picture": "Finish in the top 25 to unlock a public profile picture.",
            "number_one_streak": "Hold #1 for consecutive weeks to earn champion badges: Week 1 bronze, Week 2 silver, Week 3 gold, then keep stacking your streak.",
        },
    }


@router.get("/all-time")
async def all_time_leaderboard(db: AsyncSession = Depends(get_db)) -> dict:
    result = await db.execute(select(User).order_by(desc(User.all_time_best_score), User.username).limit(25))
    users = result.scalars().all()
    return {
        "items": [serialize_leaderboard_user(user, index + 1, "all_time_best_score") for index, user in enumerate(users)],
        "incentives": {
            "top_25_profile_picture": "All-time top 25 players can display a profile picture beside their leaderboard name.",
            "number_one_streak": "Stay #1 week after week to keep stacking champion badges.",
        },
    }


@router.get("/me/rank")
async def my_rank(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    daily_result = await db.execute(select(User).order_by(desc(User.daily_best_score), User.username))
    daily_users = daily_result.scalars().all()
    daily_rank = next((index + 1 for index, user in enumerate(daily_users) if user.id == current_user.id), None)

    all_time_result = await db.execute(select(User).order_by(desc(User.all_time_best_score), User.username))
    all_time_users = all_time_result.scalars().all()
    all_time_rank = next((index + 1 for index, user in enumerate(all_time_users) if user.id == current_user.id), None)

    return {
        "daily_rank": daily_rank,
        "all_time_rank": all_time_rank,
        "profile_picture_unlocked": current_user.profile_picture_unlocked,
        "number_one_weeks": current_user.number_one_weeks,
        "next_incentive": current_user.next_badge_goal,
    }
