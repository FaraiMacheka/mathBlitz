# Security Hardening Checklist

## Current Baseline
- PostgreSQL-backed users, leaderboard entries, and score history are now stored through SQLAlchemy models.
- Passwords are hashed with bcrypt via Passlib before being saved.
- Login and registration endpoints are rate-limited in memory.
- Protected REST endpoints now require a bearer token.
- WebSocket connections now reject invalid bearer tokens when a token is supplied.
- Terms and privacy consent are collected during registration.

## High Priority Next Steps
- Rotate the current `SECRET_KEY` to a long random production secret before any public deployment.
- Move all secrets out of checked-in or shared local env examples and into a real secrets manager.
- Add Alembic migrations so schema changes are tracked instead of relying on `create_all`.
- Replace in-memory auth rate limiting with a shared store such as Redis so limits hold across restarts and multiple instances.
- Add OTP verification for mobile numbers before treating an account as fully trusted.
- Record consent timestamps and policy version numbers for Terms and Privacy acceptance.
- Validate and authorize WebSocket gameplay actions against a user or guest session identity instead of trusting the room alone.

## Gameplay and Leaderboard Integrity
- Persist completed game sessions, submitted answers, and final rankings in PostgreSQL.
- Recompute badge awards from trusted persisted weekly rankings instead of seeded profile fields.
- Prevent score inflation by verifying timers, question order, and answer events server-side.
- Add abuse monitoring for repeated room creation, answer spam, and suspicious scoring bursts.

## Application Security
- Add token refresh, logout invalidation, and optional short-lived access tokens for production.
- Add structured audit logging for login attempts, registration, consent capture, and leaderboard award changes.
- Restrict CORS origins per environment and avoid permissive development values in production.
- Add request validation schemas instead of raw `dict` payloads for auth and gameplay endpoints.
- Add profile picture upload validation before enabling custom images for top 25 players.

## Release Gate
Do not treat the current build as production-ready until secret rotation, OTP verification, persistent gameplay records, migration support, and shared rate limiting are in place.
