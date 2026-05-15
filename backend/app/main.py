import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from hmac import compare_digest
from urllib.parse import quote_plus

from fastapi import FastAPI, Form, HTTPException, Request, WebSocket, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.openapi.utils import get_openapi
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from jose import JWTError, jwt
from sqlalchemy import text

from app.config import get_settings
from app.database import AsyncSessionLocal
from app.logging_config import configure_logging
from app.routers import auth, game, leaderboard, profile
from app.services.db_seed import create_tables, seed_database
from app.websocket.events import handle_game_socket

configure_logging()
log = logging.getLogger("app.main")

settings = get_settings()
DOCS_COOKIE_NAME = "mathblitz_docs_session"
DOCS_LOGIN_PATH = "/docs/login"
DOCS_HOME_PATH = "/docs"
OPENAPI_PATH = "/openapi.json"


def _validate_cors_origins() -> list[str]:
    origins = settings.cors_origin_list
    if "*" in origins:
        if settings.is_production:
            raise RuntimeError("CORS_ORIGINS cannot include '*' when APP_ENV is production")
        log.warning("cors.wildcard_allowed_in_dev", extra={"audit": {"event": "cors.wildcard_allowed_in_dev"}})
    if settings.is_production and not origins:
        raise RuntimeError("CORS_ORIGINS must list at least one origin in production")
    return origins


@asynccontextmanager
async def lifespan(_: FastAPI):
    if settings.is_production and settings.seed_on_startup:
        raise RuntimeError("SEED_ON_STARTUP must be disabled when APP_ENV is production")
    if settings.auto_create_tables:
        await create_tables()
    if settings.seed_on_startup:
        await seed_database()
    yield


app = FastAPI(title=settings.app_name, docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_validate_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _ensure_docs_credentials_configured() -> None:
    if not settings.admin_end_points_user or not settings.admin_end_points_password:
        raise HTTPException(status_code=503, detail="Admin docs credentials are not configured")


def _create_docs_token(username: str) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(hours=8)
    payload = {"sub": username, "scope": "docs_admin", "exp": expires_at}
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def _verify_docs_token(token: str | None) -> bool:
    if not token:
        return False

    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    except JWTError:
        return False

    return payload.get("scope") == "docs_admin" and payload.get("sub") == settings.admin_end_points_user


def _redirect_to_docs_login(message: str | None = None) -> RedirectResponse:
    target = DOCS_LOGIN_PATH if not message else f"{DOCS_LOGIN_PATH}?message={quote_plus(message)}"
    return RedirectResponse(url=target, status_code=303)


def _get_docs_login_html(message: str = "") -> str:
    safe_message = message.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return f"""
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Math Blitz Docs Login</title>
  <style>
    :root {{
      --bg: #0a0b12;
      --surface: #151826;
      --surface-2: #1d2335;
      --border: #2a3451;
      --text: #eef2ff;
      --muted: #9aa7c7;
      --accent: #f6c445;
      --danger: #ff6b6b;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      font-family: "Segoe UI", sans-serif;
      color: var(--text);
      background:
        radial-gradient(circle at top left, rgba(246, 196, 69, 0.15), transparent 30%),
        radial-gradient(circle at bottom right, rgba(90, 177, 255, 0.15), transparent 30%),
        var(--bg);
    }}
    .panel {{
      width: min(480px, 100%);
      padding: 28px;
      border-radius: 20px;
      border: 1px solid var(--border);
      background: rgba(21, 24, 38, 0.94);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    }}
    .eyebrow {{
      margin: 0 0 10px;
      text-transform: uppercase;
      letter-spacing: 0.14em;
      color: var(--accent);
      font-size: 12px;
    }}
    h1 {{ margin: 0 0 8px; font-size: 34px; }}
    p {{ margin: 0 0 18px; color: var(--muted); line-height: 1.5; }}
    form {{ display: grid; gap: 14px; }}
    label {{ display: grid; gap: 8px; color: var(--muted); font-size: 14px; }}
    input {{
      width: 100%;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 16px;
    }}
    button {{
      padding: 12px 18px;
      border-radius: 999px;
      border: 1px solid transparent;
      background: var(--accent);
      color: #1b1404;
      font-weight: 700;
      cursor: pointer;
    }}
    .error {{
      margin-bottom: 16px;
      padding: 12px 14px;
      border-radius: 14px;
      border: 1px solid rgba(255, 107, 107, 0.3);
      background: rgba(255, 107, 107, 0.08);
      color: #ffd7d7;
    }}
  </style>
</head>
<body>
  <section class="panel">
    <p class="eyebrow">Math Blitz Admin</p>
    <h1>API Docs Login</h1>
    <p>Sign in with your admin docs credentials to open Swagger UI.</p>
    {f'<div class="error">{safe_message}</div>' if safe_message else ''}
    <form method="post" action="{DOCS_LOGIN_PATH}">
      <label>
        Admin user
        <input type="text" name="username" autocomplete="username" required />
      </label>
      <label>
        Password
        <input type="password" name="password" autocomplete="current-password" required />
      </label>
      <button type="submit">Open Docs</button>
    </form>
  </section>
</body>
</html>
"""


app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(game.router, prefix=settings.api_prefix)
app.include_router(leaderboard.router, prefix=settings.api_prefix)
app.include_router(profile.router, prefix=settings.api_prefix)


@app.get("/health")
async def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@app.get(f"{settings.api_prefix}/health")
async def deep_healthcheck() -> dict:
    db_status = "ok"
    db_error: str | None = None
    try:
        async with AsyncSessionLocal() as session:
            await session.execute(text("SELECT 1"))
    except Exception as exc:
        db_status = "down"
        db_error = str(exc)
    body: dict = {
        "status": "ok" if db_status == "ok" else "degraded",
        "env": settings.app_env,
        "version": "1.0.0",
        "db": db_status,
    }
    if db_error:
        body["db_error"] = db_error
    status_code = status.HTTP_200_OK if db_status == "ok" else status.HTTP_503_SERVICE_UNAVAILABLE
    return JSONResponse(content=body, status_code=status_code)


@app.get(DOCS_LOGIN_PATH, response_class=HTMLResponse)
async def docs_login_page(request: Request):
    _ensure_docs_credentials_configured()
    message = request.query_params.get("message", "")
    return HTMLResponse(_get_docs_login_html(message))


@app.post(DOCS_LOGIN_PATH)
async def docs_login(username: str = Form(...), password: str = Form(...)):
    _ensure_docs_credentials_configured()
    if not compare_digest(username, settings.admin_end_points_user or "") or not compare_digest(password, settings.admin_end_points_password or ""):
        return _redirect_to_docs_login("Invalid admin docs username or password.")

    response = RedirectResponse(url=DOCS_HOME_PATH, status_code=303)
    response.set_cookie(
        key=DOCS_COOKIE_NAME,
        value=_create_docs_token(username),
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=60 * 60 * 8,
    )
    return response


@app.get("/docs/logout")
async def docs_logout():
    response = _redirect_to_docs_login("Signed out of API docs.")
    response.delete_cookie(DOCS_COOKIE_NAME)
    return response


@app.get(OPENAPI_PATH)
async def protected_openapi(request: Request) -> dict:
    _ensure_docs_credentials_configured()
    if not _verify_docs_token(request.cookies.get(DOCS_COOKIE_NAME)):
        raise HTTPException(status_code=401, detail="Docs authentication required")
    return get_openapi(title=app.title, version="1.0.0", routes=app.routes)


@app.get(DOCS_HOME_PATH, response_class=HTMLResponse, response_model=None)
async def protected_docs(request: Request):
    _ensure_docs_credentials_configured()
    if not _verify_docs_token(request.cookies.get(DOCS_COOKIE_NAME)):
        return _redirect_to_docs_login("Please sign in to access the API docs.")
    return get_swagger_ui_html(openapi_url=OPENAPI_PATH, title=f"{app.title} Docs")


@app.websocket("/ws/game/{room_code}")
async def game_socket(websocket: WebSocket, room_code: str) -> None:
    await handle_game_socket(room_code, websocket)
