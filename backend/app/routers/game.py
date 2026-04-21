from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.models.user import User
from app.services.game_persistence import get_persisted_session_result, persist_authenticated_result
from app.services.game_engine import ROOMS, create_room, get_room, get_session_result, public_room
from app.utils.security import get_optional_current_user
from app.websocket.events import generate_room_code

router = APIRouter(prefix="/game", tags=["game"])


class CreateGameRequest(BaseModel):
    mode: Literal["multiplayer", "solo"] = "multiplayer"
    operation: Literal["add", "sub", "mul", "div", "mixed"] = "mixed"
    difficulty: Literal["easy", "medium", "hard", "extreme"] = "medium"


def build_player_identity(current_user: User | None) -> dict | None:
    if not current_user:
        return None
    return {
        "user_id": current_user.id,
        "username": current_user.username,
        "avatar": current_user.profile_avatar,
    }


@router.post("/create")
async def create_game(payload: CreateGameRequest, current_user: User | None = Depends(get_optional_current_user)) -> dict:
    room_code = generate_room_code()
    create_room(room_code, payload.operation, payload.difficulty, build_player_identity(current_user))
    return public_room(ROOMS[room_code])


@router.get("/join/{room_code}")
async def join_game(room_code: str, current_user: User | None = Depends(get_optional_current_user)) -> dict:
    session = get_room(room_code)
    player_identity = build_player_identity(current_user)
    if player_identity:
        me = next((player for player in session["players"] if player.get("is_me")), None)
        session["player_identity"] = player_identity
        if me:
            me["username"] = player_identity["username"]
            me["user_id"] = player_identity["user_id"]
            me["avatar"] = player_identity["avatar"]
    return public_room(session)


@router.get("/session/{session_id}")
async def get_session(session_id: str) -> dict:
    result = get_session_result(session_id)
    if not result:
        result = await get_persisted_session_result(session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    for room in ROOMS.values():
        if room["session_id"] == session_id:
            result = await persist_authenticated_result(result, room)
            room["result_snapshot"] = result
            break
    return result
