from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal, Base, engine
from app.models import ScoreHistory, User
from app.utils.security import hash_password

AVATARS = ["🦊", "🐼", "🦁", "🐯", "🐨", "🦉", "🐸", "🐙", "🐧", "🦄", "🐉", "🦋", "🦅", "🐺", "🦓", "🦜", "🐻", "🦇", "🐢", "🦔", "🐬", "🦒", "🐝", "🦩", "🐅"]


def build_champion_badges(weeks: int) -> list[str]:
    badges = []
    for week in range(1, weeks + 1):
        medal = "🥉" if week == 1 else "🥈" if week == 2 else "🥇"
        badges.append(f"{medal} Week {week} Champion")
    return badges


async def create_tables() -> None:
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)


async def seed_database() -> None:
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User))
        if result.scalars().first():
            return

        users = []
        for index in range(25):
            rank = index + 1
            username = "MathKing99" if rank == 1 else "QuickCalc" if rank == 2 else f"BlitzUser{rank:02d}"
            number_one_weeks = 3 if rank == 1 else 0
            user = User(
                username=username,
                mobile_number=f"+2771000{rank:04d}",
                password_hash=hash_password("Password1!"),
                xp=max(1000, 3000 - (rank * 40)),
                level=max(1, 18 - (rank // 2)),
                total_games=60 - rank,
                average_accuracy=max(0.62, 0.96 - (rank * 0.01)),
                daily_best_score=320 - (index * 7),
                all_time_best_score=2200 - (index * 35),
                profile_picture_unlocked=rank <= 25,
                profile_avatar=AVATARS[index],
                number_one_weeks=number_one_weeks,
                badges=["speedster", "streak-10"] if rank <= 10 else ["speedster"],
                champion_badges=build_champion_badges(number_one_weeks),
                next_badge_goal=(
                    "Stay #1 for a fourth straight week to unlock the Week 4 champion badge."
                    if rank == 1
                    else "Reach #1 and keep the position for a full week to start your champion streak."
                ),
                accepted_terms=True,
                accepted_privacy=True,
            )
            db.add(user)
            users.append(user)

        await db.flush()

        history_rows = []
        for index, user in enumerate(users[:8]):
            history_rows.extend(
                [
                    ScoreHistory(user_id=user.id, operation="mixed", difficulty="medium", score=max(80, user.daily_best_score - 20), accuracy=0.90, rank=index + 1),
                    ScoreHistory(user_id=user.id, operation="mul", difficulty="hard", score=max(60, user.daily_best_score - 45), accuracy=0.86, rank=min(index + 2, 25)),
                ]
            )

        for item in history_rows:
            db.add(item)

        await db.commit()
