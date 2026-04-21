# Security Hardening Checklist

## Current Baseline
- PostgreSQL-backed users, leaderboard entries, and score history are stored through SQLAlchemy models.
- Passwords are hashed with bcrypt via Passlib (default scheme; pbkdf2_sha256 kept for legacy verify).
- Login and registration endpoints are rate-limited in memory.
- Protected REST endpoints require a bearer token.
- WebSocket connections reject invalid bearer tokens when a token is supplied; `REQUIRE_WEBSOCKET_AUTH=true` makes a token mandatory.
- Terms and privacy consent are collected during registration.
- Auth and game endpoints validate inputs via Pydantic models rather than raw `dict` payloads.
- `submit_answer` enforces one submission per question (by `q_id`) and is rate-capped at 10/sec per socket.
- Auto-create-tables and demo seeding are gated by `AUTO_CREATE_TABLES` / `SEED_ON_STARTUP`; prod boot refuses to seed when `APP_ENV=production`.

## High Priority Next Steps
- Rotate the current `SECRET_KEY` to a long random production secret before any public deployment.
- Move all secrets out of checked-in or shared local env examples and into a real secrets manager.
- Add Alembic migrations so schema changes are tracked instead of relying on `create_all`.
- Replace in-memory auth rate limiting with a shared store such as Redis so limits hold across restarts and multiple instances.
- Add OTP verification for mobile numbers before treating an account as fully trusted.
- Record consent timestamps and policy version numbers for Terms and Privacy acceptance.
- Bind WebSocket identity to the authenticated user on connect and check it per gameplay action (currently any client for a given room is the single "me" slot).

## Gameplay and Leaderboard Integrity
- Persist completed game sessions, submitted answers, and final rankings in PostgreSQL. (Sessions persisted; per-answer log still missing.)
- Recompute badge awards from trusted persisted weekly rankings instead of seeded profile fields.
- Prevent score inflation by verifying timers, question order, and answer events server-side. (Question single-use now enforced; timer and ordering still need scheduled job verification.)
- Add abuse monitoring for repeated room creation, answer spam, and suspicious scoring bursts.

## Application Security
- Add token refresh, logout invalidation, and optional short-lived access tokens for production.
- Add structured audit logging for login attempts, registration, consent capture, and leaderboard award changes.
- Restrict CORS origins per environment and avoid permissive development values in production.
- Add profile picture upload validation before enabling custom images for top 25 players.

## Release Gate
Do not treat the current build as production-ready until secret rotation, OTP verification, persistent gameplay records, migration support, and shared rate limiting are in place.
