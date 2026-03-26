from fastapi import APIRouter

router = APIRouter(prefix="/leaderboard", tags=["leaderboard"])

AVATARS = ["🦊", "🐼", "🦁", "🐯", "🐨", "🦉", "🐸", "🐙", "🐧", "🦄", "🐉", "🦋", "🦅", "🐺", "🦓", "🦜", "🐻", "🦇", "🐢", "🦔", "🐬", "🦒", "🐝", "🦩", "🐅"]


def build_board(prefix: str, base_score: int, step: int) -> list[dict]:
    items = []
    for index in range(25):
        rank = index + 1
        username = "QuickCalc" if rank == 2 else "MathKing99" if rank == 1 else f"{prefix}{rank:02d}"
        items.append(
            {
                "username": username,
                "score": base_score - (index * step),
                "rank": rank,
                "avatar": AVATARS[index],
                "profile_picture_unlocked": rank <= 25,
                "number_one_weeks": 3 if rank == 1 else 0,
                "weekly_badges": ["🥉 Week 1 Champion", "🥈 Week 2 Champion", "🥇 Week 3 Champion"] if rank == 1 else [],
            }
        )
    return items


@router.get("/daily")
async def daily_leaderboard() -> dict:
    return {
        "items": build_board("BlitzDaily", 320, 7),
        "incentives": {
            "top_25_profile_picture": "Finish in the top 25 to unlock a public profile picture.",
            "number_one_streak": "Hold #1 for consecutive weeks to earn champion badges: Week 1 bronze, Week 2 silver, Week 3 gold, then continue leveling upward.",
        },
    }


@router.get("/all-time")
async def all_time_leaderboard() -> dict:
    return {
        "items": build_board("BlitzAllTime", 2200, 35),
        "incentives": {
            "top_25_profile_picture": "All-time top 25 players can display a profile picture beside their leaderboard name.",
            "number_one_streak": "Stay #1 week after week to keep stacking champion badges.",
        },
    }


@router.get("/me/rank")
async def my_rank() -> dict:
    return {
        "daily_rank": 12,
        "all_time_rank": 21,
        "profile_picture_unlocked": True,
        "number_one_weeks": 0,
        "next_incentive": "Reach the weekly top spot to begin earning champion streak badges.",
    }
