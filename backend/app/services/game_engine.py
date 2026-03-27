from app.utils.question_gen import generate_question

ROOMS: dict[str, dict] = {}


def build_demo_players() -> list[dict]:
    return [
        {"username": "MathKing99", "score": 120, "streak": 4, "best_streak": 7, "answered": 12, "incorrect": 3, "is_me": False},
        {"username": "QuickCalc", "score": 90, "streak": 2, "best_streak": 5, "answered": 9, "incorrect": 4, "is_me": False},
        {"username": "You", "score": 0, "streak": 0, "best_streak": 0, "answered": 0, "incorrect": 0, "is_me": True},
    ]


def create_room(room_code: str, operation: str, difficulty: str) -> dict:
    question = generate_question(operation, difficulty)
    session = {
        "session_id": f"session-{room_code.lower()}",
        "room_code": room_code,
        "mode": "multiplayer",
        "operation": operation,
        "difficulty": difficulty,
        "duration_seconds": 60,
        "seconds_remaining": 60,
        "status": "lobby",
        "countdown": None,
        "timer_task_running": False,
        "current_answer": question["answer"],
        "question_counter": 1,
        "players": build_demo_players(),
        "current_question": {
            "q_id": "q-1",
            "question": question["question"],
            "question_num": 1,
            "operation": question["operation"],
        },
        "incorrect_answers": [],
        "final_rankings": [],
    }
    ROOMS[room_code] = session
    return session


def get_room(room_code: str) -> dict:
    if room_code not in ROOMS:
        create_room(room_code, "mixed", "medium")
    return ROOMS[room_code]


def get_me(session: dict) -> dict:
    for player in session["players"]:
        if player.get("is_me"):
            return player
    return session["players"][-1]


def sort_players(players: list[dict]) -> list[dict]:
    return sorted(players, key=lambda player: (-player["score"], player["username"]))


def public_room(session: dict) -> dict:
    return {
        "session_id": session["session_id"],
        "room_code": session["room_code"],
        "mode": session["mode"],
        "operation": session["operation"],
        "difficulty": session["difficulty"],
        "duration_seconds": session["duration_seconds"],
        "seconds_remaining": session["seconds_remaining"],
        "status": session["status"],
        "players": session["players"],
        "current_question": session["current_question"],
    }


def next_question(room_code: str) -> dict | None:
    session = get_room(room_code)
    if session["status"] != "active":
        return None

    question = generate_question(session["operation"], session["difficulty"])
    session["question_counter"] += 1
    session["current_answer"] = question["answer"]
    session["current_question"] = {
        "q_id": f"q-{session['question_counter']}",
        "question": question["question"],
        "question_num": session["question_counter"],
        "operation": question["operation"],
    }
    return session["current_question"]


def submit_answer(room_code: str, answer: int) -> dict:
    session = get_room(room_code)
    me = get_me(session)
    current_question = session["current_question"]
    correct_answer = session["current_answer"]
    correct = answer == correct_answer
    if correct:
        me["answered"] += 1
        me["streak"] += 1
        me["best_streak"] = max(me.get("best_streak", 0), me["streak"])
        if me["streak"] >= 20:
            points = 30
            multiplier = 3.0
        elif me["streak"] >= 10:
            points = 20
            multiplier = 2.0
        elif me["streak"] >= 5:
            points = 15
            multiplier = 1.5
        else:
            points = 10
            multiplier = 1.0
        me["score"] += points
    else:
        me["incorrect"] = me.get("incorrect", 0) + 1
        session["incorrect_answers"].append(
            {
                "question": current_question["question"],
                "question_num": current_question["question_num"],
                "submitted_answer": answer,
                "correct_answer": correct_answer,
            }
        )
        session["incorrect_answers"] = session["incorrect_answers"][-8:]
        me["streak"] = 0
        points = 0
        multiplier = 1.0

    session["players"] = sort_players(session["players"])
    return {
        "correct": correct,
        "score": me["score"],
        "streak": me["streak"],
        "best_streak": me.get("best_streak", 0),
        "multiplier": multiplier,
        "players": session["players"],
        "points_awarded": points,
        "submitted_answer": answer,
        "correct_answer": correct_answer,
        "question": current_question["question"],
        "incorrect_count": me.get("incorrect", 0),
    }


def start_game(room_code: str) -> dict:
    session = get_room(room_code)
    session["status"] = "countdown"
    session["countdown"] = 3
    session["seconds_remaining"] = session["duration_seconds"]
    return public_room(session)


def activate_game(room_code: str) -> dict:
    session = get_room(room_code)
    session["status"] = "active"
    session["countdown"] = None
    return public_room(session)


def tick_timer(room_code: str) -> int:
    session = get_room(room_code)
    session["seconds_remaining"] = max(session["seconds_remaining"] - 1, 0)
    return session["seconds_remaining"]


def finalize_game(room_code: str) -> dict:
    session = get_room(room_code)
    session["status"] = "finished"
    session["timer_task_running"] = False
    session["final_rankings"] = [
        {
            "rank": index + 1,
            "username": player["username"],
            "score": player["score"],
            "answered": player["answered"],
            "incorrect": player.get("incorrect", 0),
            "streak": player["streak"],
            "best_streak": player.get("best_streak", player["streak"]),
            "is_me": player.get("is_me", False),
        }
        for index, player in enumerate(sort_players(session["players"]))
    ]
    me = get_me(session)
    total_attempts = me["answered"] + me.get("incorrect", 0)
    accuracy = round((me["answered"] / total_attempts) * 100, 1) if total_attempts else 0.0
    return {
        "session_id": session["session_id"],
        "room_code": session["room_code"],
        "final_rankings": session["final_rankings"],
        "incorrect_answers": session.get("incorrect_answers", []),
        "stats": {
            "score": me["score"],
            "correct": me["answered"],
            "incorrect": me.get("incorrect", 0),
            "accuracy": accuracy,
            "best_streak": me.get("best_streak", me["streak"]),
            "xp_earned": me["answered"] * 2 + (50 if session["final_rankings"] and session["final_rankings"][0]["is_me"] else 0),
        },
    }


def get_session_result(session_id: str) -> dict | None:
    for room in ROOMS.values():
        if room["session_id"] == session_id:
            if not room["final_rankings"]:
                return finalize_game(room["room_code"])
            me = get_me(room)
            total_attempts = me["answered"] + me.get("incorrect", 0)
            accuracy = round((me["answered"] / total_attempts) * 100, 1) if total_attempts else 0.0
            return {
                "session_id": room["session_id"],
                "room_code": room["room_code"],
                "final_rankings": room["final_rankings"],
                "incorrect_answers": room.get("incorrect_answers", []),
                "stats": {
                    "score": me["score"],
                    "correct": me["answered"],
                    "incorrect": me.get("incorrect", 0),
                    "accuracy": accuracy,
                    "best_streak": me.get("best_streak", me["streak"]),
                    "xp_earned": me["answered"] * 2 + (50 if room["final_rankings"] and room["final_rankings"][0]["is_me"] else 0),
                },
            }
    return None
