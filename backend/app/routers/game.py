from fastapi import APIRouter, HTTPException

from app.services.game_engine import ROOMS, create_room, get_room, get_session_result, public_room
from app.websocket.events import generate_room_code

router = APIRouter(prefix="/game", tags=["game"])


@router.post("/create")
async def create_game(payload: dict) -> dict:
    room_code = generate_room_code()
    create_room(room_code, payload.get("operation", "mixed"), payload.get("difficulty", "medium"))
    return public_room(ROOMS[room_code])


@router.get("/join/{room_code}")
async def join_game(room_code: str) -> dict:
    return public_room(get_room(room_code))


@router.get("/session/{session_id}")
async def get_session(session_id: str) -> dict:
    result = get_session_result(session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    return result
