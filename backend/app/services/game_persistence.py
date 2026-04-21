from sqlalchemy import desc, select

from app.database import AsyncSessionLocal
from app.models.game_session import GameSession
from app.models.score_history import ScoreHistory
from app.models.user import User


def _derive_level(xp: int) -> int:
    return max(1, (xp // 250) + 1)


def _derive_next_badge_goal(rank: int | None, number_one_weeks: int) -> str:
    if rank == 1:
        next_week = number_one_weeks + 1
        return f"Stay #1 for another week to unlock the Week {next_week} champion badge."
    if rank and rank <= 25:
        return "Push for the #1 weekly spot to begin your champion badge streak."
    return "Finish in the top 25 to unlock an avatar, then chase the weekly #1 streak badges."


async def persist_authenticated_result(result: dict, session: dict) -> dict:
    player_identity = session.get("player_identity") or {}
    user_id = player_identity.get("user_id")
    if session.get("persisted"):
        return result

    async with AsyncSessionLocal() as db:
        existing_session = await db.execute(select(GameSession).where(GameSession.session_id == result["session_id"]))
        if existing_session.scalar_one_or_none():
            session["persisted"] = True
            result["stats"]["persisted"] = True
            return result

        if user_id:
            user = await db.get(User, user_id)
        else:
            user = None

        stats = result["stats"]
        my_ranking = next((item for item in result["final_rankings"] if item.get("is_me")), None)
        accuracy = 0.0
        if session.get("question_counter"):
            accuracy = stats["correct"] / max(session["question_counter"], 1)

        if user:
            user.total_games += 1
            user.xp += stats["xp_earned"]
            user.level = _derive_level(user.xp)
            user.average_accuracy = (
                ((user.average_accuracy * (user.total_games - 1)) + accuracy) / user.total_games if user.total_games else accuracy
            )
            user.daily_best_score = max(user.daily_best_score, stats["score"])
            user.all_time_best_score = max(user.all_time_best_score, stats["score"])

            if player_identity.get("username"):
                user.username = player_identity["username"]
            if player_identity.get("avatar") and user.profile_picture_unlocked:
                user.profile_avatar = player_identity["avatar"]

            db.add(
                ScoreHistory(
                    user_id=user.id,
                    operation=session["operation"],
                    difficulty=session["difficulty"],
                    score=stats["score"],
                    accuracy=accuracy,
                    rank=my_ranking["rank"] if my_ranking else 0,
                )
            )
            await db.flush()

            leaderboard_result = await db.execute(select(User).order_by(desc(User.daily_best_score), User.username))
            leaderboard_users = leaderboard_result.scalars().all()
            daily_rank = next((index + 1 for index, item in enumerate(leaderboard_users) if item.id == user.id), None)
            user.profile_picture_unlocked = bool(daily_rank and daily_rank <= 25)
            user.next_badge_goal = _derive_next_badge_goal(daily_rank, user.number_one_weeks)

            result["stats"]["level"] = user.level
            result["stats"]["total_games"] = user.total_games
            result["stats"]["daily_best_score"] = user.daily_best_score
            result["stats"]["all_time_best_score"] = user.all_time_best_score

        db.add(
            GameSession(
                session_id=result["session_id"],
                room_code=result["room_code"],
                user_id=user.id if user else None,
                operation=session["operation"],
                difficulty=session["difficulty"],
                result_payload=result,
            )
        )

        await db.commit()

    session["persisted"] = True
    result["stats"]["persisted"] = True
    return result


async def get_persisted_session_result(session_id: str) -> dict | None:
    async with AsyncSessionLocal() as db:
        persisted = await db.execute(select(GameSession).where(GameSession.session_id == session_id))
        game_session = persisted.scalar_one_or_none()
        if not game_session:
            return None
        return game_session.result_payload
