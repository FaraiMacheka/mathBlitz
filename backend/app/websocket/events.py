import asyncio
import json
import logging
import time
import uuid
from collections import deque

from fastapi import WebSocket, WebSocketDisconnect, status

from app.config import get_settings
from app.logging_config import audit
from app.services.game_persistence import persist_authenticated_result
from app.services.game_engine import (
    ROOMS,
    activate_game,
    finalize_game,
    get_room,
    next_question,
    public_room,
    start_game,
    submit_answer,
    tick_timer,
)
from app.utils.room_codes import random_room_code
from app.utils.security import decode_access_token

settings = get_settings()
log = logging.getLogger("app.ws")
ROOM_CONNECTIONS: dict[str, list[WebSocket]] = {}
ANSWER_RATE_WINDOW_SECONDS = 1.0
ANSWER_RATE_LIMIT = 10
ROOM_CODE_MAX_ATTEMPTS = 8


def generate_room_code() -> str:
    """Return a memorable `{adj}{noun}-{nn}` code that isn't already in use."""
    for _ in range(ROOM_CODE_MAX_ATTEMPTS):
        code = random_room_code()
        if code not in ROOMS:
            return code
    # Pathological collision (the word/number space is exhausted in-process);
    # fall back to a uniquified variant so create_room never deadlocks.
    return f"{random_room_code()}-{uuid.uuid4().hex[:4]}"


async def broadcast(room_code: str, message: dict) -> None:
    sockets = ROOM_CONNECTIONS.get(room_code, [])
    living: list[WebSocket] = []
    for socket in sockets:
        try:
            await socket.send_json(message)
            living.append(socket)
        except Exception as exc:
            audit(log, "ws.broadcast.failure", room=room_code, error=str(exc))
            continue
    ROOM_CONNECTIONS[room_code] = living


async def run_countdown_and_timer(room_code: str) -> None:
    session = get_room(room_code)
    if session.get("timer_task_running"):
        return

    session["timer_task_running"] = True
    start_game(room_code)

    for countdown in range(3, 0, -1):
        await broadcast(room_code, {"type": "game_starting", "payload": {"countdown": countdown}})
        await asyncio.sleep(1)

    session = activate_game(room_code)
    await broadcast(room_code, {"type": "room_state", "payload": session})
    await broadcast(room_code, {"type": "new_question", "payload": get_room(room_code)["current_question"]})

    while get_room(room_code)["seconds_remaining"] > 0:
        await asyncio.sleep(1)
        remaining = tick_timer(room_code)
        await broadcast(room_code, {"type": "timer_tick", "payload": {"seconds_remaining": remaining}})

    result = finalize_game(room_code)
    result = await persist_authenticated_result(result, get_room(room_code))
    get_room(room_code)["result_snapshot"] = result
    await broadcast(room_code, {"type": "game_over", "payload": result})


def _room_owner_id(session: dict) -> str | None:
    me = next((player for player in session.get("players", []) if player.get("is_me")), None)
    return (me or {}).get("user_id")


async def handle_game_socket(room_code: str, websocket: WebSocket) -> None:
    client_ip = websocket.client.host if websocket.client else "unknown"
    token = websocket.query_params.get("token")
    ws_user_id: str | None = None

    if not token and settings.require_websocket_auth:
        audit(log, "ws.auth.missing_token", room=room_code, ip=client_ip)
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    if token:
        try:
            payload = decode_access_token(token)
            ws_user_id = payload.get("sub")
        except Exception as exc:
            audit(log, "ws.auth.invalid_token", room=room_code, ip=client_ip, error=str(exc))
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

    await websocket.accept()
    audit(log, "ws.connect", room=room_code, ip=client_ip, user_id=ws_user_id)
    ROOM_CONNECTIONS.setdefault(room_code, []).append(websocket)
    session = get_room(room_code)
    room_owner_id = _room_owner_id(session)
    if room_owner_id and room_owner_id != ws_user_id:
        audit(log, "ws.identity.mismatch", room=room_code, ip=client_ip,
              ws_user_id=ws_user_id, room_owner_id=room_owner_id)
        await websocket.send_json({"type": "error", "payload": {"code": "identity_mismatch",
                                   "message": "This room belongs to another player."}})
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await websocket.send_json({"type": "room_state", "payload": public_room(session)})
    answer_submissions: deque[float] = deque()

    try:
        while True:
            raw_message = await websocket.receive_text()
            message = json.loads(raw_message)
            event_type = message.get("type")

            if event_type in {"player_ready", "request_next", "submit_answer"}:
                current_owner = _room_owner_id(get_room(room_code))
                if current_owner and current_owner != ws_user_id:
                    await websocket.send_json({"type": "error", "payload": {
                        "code": "identity_mismatch",
                        "message": "Action rejected — this room belongs to another player.",
                    }})
                    continue

            if event_type == "player_ready":
                session = get_room(room_code)
                if not session.get("timer_task_running") and session["status"] in {"lobby", "finished"}:
                    asyncio.create_task(run_countdown_and_timer(room_code))
            elif event_type == "request_next":
                question = next_question(room_code)
                if question:
                    await websocket.send_json({"type": "new_question", "payload": question})
            elif event_type == "submit_answer":
                session = get_room(room_code)
                if session["status"] != "active":
                    continue
                now = time.monotonic()
                while answer_submissions and answer_submissions[0] <= now - ANSWER_RATE_WINDOW_SECONDS:
                    answer_submissions.popleft()
                if len(answer_submissions) >= ANSWER_RATE_LIMIT:
                    audit(log, "ws.rate_limited", room=room_code, ip=client_ip, user_id=ws_user_id)
                    await websocket.send_json({"type": "answer_result", "payload": {"correct": False, "error": "rate_limited"}})
                    continue
                answer_submissions.append(now)
                try:
                    submitted_answer = int(message.get("answer", 0))
                except (TypeError, ValueError):
                    await websocket.send_json({"type": "answer_result", "payload": {"correct": False, "error": "invalid_answer"}})
                    continue
                result = submit_answer(room_code, submitted_answer)
                await websocket.send_json({"type": "answer_result", "payload": result})
                await broadcast(room_code, {"type": "score_update", "payload": {"players": result["players"]}})
    except WebSocketDisconnect:
        audit(log, "ws.disconnect", room=room_code, ip=client_ip, user_id=ws_user_id)
    except Exception as exc:
        audit(log, "ws.error", room=room_code, ip=client_ip, user_id=ws_user_id, error=str(exc))
        raise
    finally:
        ROOM_CONNECTIONS[room_code] = [socket for socket in ROOM_CONNECTIONS.get(room_code, []) if socket != websocket]
