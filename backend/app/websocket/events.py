import asyncio
import json
import random
import string

from fastapi import WebSocket, WebSocketDisconnect, status

from app.utils.security import decode_access_token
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

ROOM_CONNECTIONS: dict[str, list[WebSocket]] = {}


def generate_room_code(length: int = 8) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(random.choice(alphabet) for _ in range(length))


async def broadcast(room_code: str, message: dict) -> None:
    sockets = ROOM_CONNECTIONS.get(room_code, [])
    living: list[WebSocket] = []
    for socket in sockets:
        try:
            await socket.send_json(message)
            living.append(socket)
        except Exception as exc:
            print(f"[ws] broadcast failure room={room_code}: {exc}")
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
    await broadcast(room_code, {"type": "game_over", "payload": result})


async def handle_game_socket(room_code: str, websocket: WebSocket) -> None:
    print(f"[ws] incoming room={room_code} client={websocket.client}")
    token = websocket.query_params.get("token")
    if token:
        try:
            decode_access_token(token)
        except Exception as exc:
            print(f"[ws] auth failed room={room_code}: {exc}")
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

    await websocket.accept()
    print(f"[ws] accepted room={room_code} client={websocket.client}")
    ROOM_CONNECTIONS.setdefault(room_code, []).append(websocket)
    session = get_room(room_code)
    await websocket.send_json({"type": "room_state", "payload": public_room(session)})

    try:
        while True:
            raw_message = await websocket.receive_text()
            print(f"[ws] recv room={room_code}: {raw_message}")
            message = json.loads(raw_message)
            event_type = message.get("type")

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
                result = submit_answer(room_code, int(message.get("answer", 0)))
                await websocket.send_json({"type": "answer_result", "payload": result})
                await broadcast(room_code, {"type": "score_update", "payload": {"players": result["players"]}})
    except WebSocketDisconnect:
        print(f"[ws] disconnect room={room_code} client={websocket.client}")
    except Exception as exc:
        print(f"[ws] error room={room_code}: {exc}")
        raise
    finally:
        ROOM_CONNECTIONS[room_code] = [socket for socket in ROOM_CONNECTIONS.get(room_code, []) if socket != websocket]
