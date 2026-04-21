# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend (FastAPI, Python)
```bash
cd backend
python -m venv .venv           # venv/ is already present on this machine
.venv\Scripts\activate         # Windows; frontend expects backend on port 8011
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8011
```

Requires `backend/.env` with `DATABASE_URL` and `SECRET_KEY` (see `backend/.env.example`). `DATABASE_URL` is normalized to `postgresql+asyncpg://` at runtime, so the env value should use the plain `postgresql://` scheme.

On startup the app calls `Base.metadata.create_all` and seeds 25 demo users (`MathKing99`, `QuickCalc`, `BlitzUser03`…`BlitzUser25`, all with password `Password1!`) **only when `AUTO_CREATE_TABLES` / `SEED_ON_STARTUP` are true** (defaults). The lifespan hook refuses to start if `APP_ENV=production` and `SEED_ON_STARTUP=true`. Set both flags to `false` in any staging/prod env.

### Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev        # vite on :5173
npm run build
npm run preview
```

Optional `.env` vars: `VITE_API_URL` (default `http://127.0.0.1:8011/api/v1`), `VITE_WS_URL` (default `ws://127.0.0.1:8011/ws`). `frontend/src/lib/config.js` rewrites `localhost` → `window.location.hostname` at runtime so remote devices on the LAN can use the dev server.

### Tests
No automated test suites exist in this repo. `GO_LIVE_CHECKLIST.md` tracks this as a launch blocker.

### Protected Swagger docs
`/docs`, `/openapi.json` are gated by a session cookie issued from `/docs/login`. Set `ADMIN_END_POINTS_USER` and `ADMIN_END_POINTS_PASSWORD` in the backend `.env` to enable. Without those env vars the endpoints return 503.

## Architecture

### Realtime gameplay lives in two places
- **`backend/app/services/game_engine.py`** holds `ROOMS: dict[str, dict]` — the authoritative in-memory state for every active room. Score, streak, timer, current question and answer all live here. `ROOMS` is process-local and non-persistent; restarting the backend drops every in-flight game.
- **`backend/app/websocket/events.py`** drives the round: on the first `player_ready` event it spawns `run_countdown_and_timer()`, which broadcasts `game_starting` → `new_question` → `timer_tick` (each second) → `game_over`, then calls `persist_authenticated_result` once per session.

The current engine uses a single "me" player per room (created by `build_initial_players()` — a single `is_me=True` "You" placeholder, no demo bots). `apply_player_identity` swaps the slot to the authenticated user. True multi-player room handling (multiple real clients, disconnect/reconnect, unique per-player question streams) is not yet implemented.

`submit_answer` enforces one submission per question by comparing `me["last_answered_q_id"]` against `session["current_question"]["q_id"]` — duplicate submits return `{error: "duplicate_submission"}`. The websocket handler also caps submissions per socket at 10/sec and emits `{error: "rate_limited"}` when exceeded. When `REQUIRE_WEBSOCKET_AUTH=true`, tokenless connects are closed with `1008`.

### REST vs. WebSocket split
`app/main.py` mounts four REST routers under `/api/v1`:
- `auth.py` — register/login with mobile number + password. Rate-limited in-memory via `RATE_LIMITS` deque (not multi-instance safe). Mobile numbers are normalized to `+27…` ZA format.
- `game.py` — REST room lifecycle (`POST /game/create`, `GET /game/join/{code}`, `GET /game/session/{id}`). `create`/`join` attach `player_identity` from the optional bearer token; `session` falls back from in-memory `ROOMS` to `get_persisted_session_result`.
- `leaderboard.py` — daily / all-time top 25, queried directly off `User.daily_best_score` / `User.all_time_best_score`.
- `profile.py` — public profile by username and `me/history` from `ScoreHistory`.

WebSocket endpoint `/ws/game/{room_code}` (no `/api/v1` prefix) authenticates via `?token=<jwt>`. If no token is supplied the socket still accepts — guest play is allowed. If a token is supplied and invalid, the connection is closed with `1008`.

### Auth
- JWT HS256, subject = `user.id` (UUID string), 24 h default expiry.
- `get_current_user` (required) / `get_optional_current_user` (guest-friendly) in `app/utils/security.py`.
- Passwords hashed with Passlib bcrypt (`bcrypt_rounds` configurable via env). `pbkdf2_sha256` is kept as a legacy-verify scheme so pre-cutover hashes still work.
- `authStore.js` persists `{ token, user, isGuest }` to `localStorage` under `mathblitz-auth`; `api.js` injects the token as a `Bearer` header on every request.

### Data model (SQLAlchemy async, `app/models/`)
- `User` — identity, auth, aggregate stats (`xp`, `level`, `total_games`, `average_accuracy`, `daily_best_score`, `all_time_best_score`), cosmetics (`profile_avatar`, `profile_picture_unlocked`), weekly champion state (`number_one_weeks`, `champion_badges`, `next_badge_goal`), consent flags.
- `ScoreHistory` — one row per finished round per user.
- `GameSession` — one row per `session_id`, stores the full `result_payload` JSON. `persist_authenticated_result` is idempotent on `session_id`.

`_derive_level(xp)` = `max(1, xp // 250 + 1)`. Top-25 on `daily_best_score` sets `profile_picture_unlocked = True`.

### Scoring rules (must stay in sync between server and any client-side preview)
`submit_answer` in `game_engine.py`:
- streak ≥ 20 → 30 pts, ×3.0
- streak ≥ 10 → 20 pts, ×2.0
- streak ≥ 5  → 15 pts, ×1.5
- else         → 10 pts, ×1.0
- wrong answer resets streak to 0, awards 0.

`xp_earned = answered * 2 + (50 if winner else 0)`, applied in `finalize_game`.

`utils/question_gen.py` enforces non-negative subtraction and whole-number division (`b ∈ [1..12]`, `a = b * [1..12]`).

### Frontend state
- `store/authStore.js` — persisted auth (see above).
- `store/gameStore.js` — ephemeral round state (sessionId, currentQuestion, scores, timer). Reset between matches via `reset()`.
- `hooks/useWebSocket.js` — single-socket hook that queues `send()` calls issued before `open`, exposes `{ send, isConnected, socketUrl, socketError }`.
- `pages/Game.jsx` also contains a `generateLocalQuestion` helper — used for offline/guest preview; the server-provided `current_question` is authoritative once connected.

Routes live in `App.jsx`. `/` redirects to the game page, and unknown paths redirect to `/`.

### Known gaps to keep in mind
See `SECURITY_HARDENING.md` and `GO_LIVE_CHECKLIST.md` for the tracked list. The big ones that shape implementation decisions:
- No Alembic migrations — schema changes happen via `create_all` on boot.
- No real reconnect/multi-client room handling; `ROOMS` is single-process.
- Rate limiting and `ROOMS` are in-process, so horizontal scaling is not yet safe.
- Answer timing/ordering is not independently verified server-side beyond "status == active".
