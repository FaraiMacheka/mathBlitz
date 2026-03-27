# Math Blitz Go-Live Checklist

Updated for the current branch state on 2026-03-26.

This checklist now reflects the app as it exists today:
- guest-first gameplay landing page at `/`
- React + Vite frontend
- FastAPI backend with WebSocket gameplay
- PostgreSQL-backed users, leaderboard/profile seed data, and score history
- JWT auth for protected REST routes
- protected `/docs` and `/openapi.json` behind admin login
- mobile-number registration with Terms/Privacy consent

Legend:
- `[x]` implemented in the current codebase
- `[ ]` still outstanding before production go-live
- `[~]` partially implemented or implemented only for local/dev use

## 1. Scope And UX

- [x] `/` opens directly into gameplay.
- [x] Guest users can play immediately without registering.
- [x] Users can register or login later for saved identity.
- [x] Supported operations are exposed in the UI: `add`, `sub`, `mul`, `div`, `mixed`.
- [x] Supported difficulties are exposed in the UI: `easy`, `medium`, `hard`, `extreme`.
- [x] Terms page exists at `/terms`.
- [x] Privacy page exists at `/privacy`.
- [x] Login page exists at `/login`.
- [x] Register page exists at `/register`.
- [x] Leaderboard page exists at `/leaderboard`.
- [x] Profile page exists at `/profile/:user`.
- [x] Results page exists at `/results/:id`.
- [ ] Decide whether public launch includes true multiplayer or only local practice fallback.
- [ ] Decide whether room hosting/joining should stay visible before persistent multiplayer is hardened.

## 2. Environment And Secrets

- [x] Backend uses `DATABASE_URL`.
- [x] Backend uses `SECRET_KEY`.
- [x] Backend uses `ACCESS_TOKEN_EXPIRE_MINUTES`.
- [x] Backend uses `CORS_ORIGINS`.
- [x] Backend uses admin docs credentials from `ADMIN_END_POINTS_USER` and `ADMIN_END_POINTS_PASSWORD`.
- [x] Frontend uses `VITE_API_URL`.
- [x] Frontend uses `VITE_WS_URL`.
- [ ] Rotate the current `SECRET_KEY` before any real deployment.
- [ ] Move database credentials and all secrets into a proper secret manager.
- [ ] Remove localhost values for production API and WebSocket configuration.
- [ ] Define separate dev, staging, and production env values.

## 3. Database And Persistence

- [x] PostgreSQL async connection is configured.
- [x] User model exists.
- [x] Score history model exists.
- [x] Leaderboard/profile data can load from PostgreSQL-backed tables.
- [x] Database bootstrap and seed logic exist.
- [ ] Replace `create_all` startup bootstrapping with Alembic migrations.
- [ ] Persist completed game sessions and final rankings in PostgreSQL.
- [ ] Persist badge unlock progression from trusted game/weekly ranking data instead of seed-only values.
- [ ] Add backup and restore process for production PostgreSQL.

## 4. Auth And Account Security

- [x] Registration uses mobile number instead of email.
- [x] Registration requires Terms and Privacy consent.
- [x] Password strength rules are enforced in the frontend.
- [x] Password policy is enforced in the backend.
- [x] Passwords are hashed server-side.
- [x] Login verifies stored password hashes against persisted users.
- [x] Protected REST endpoints require a bearer token.
- [x] Auth state persists in the frontend across refreshes.
- [~] In-memory rate limiting exists for register and login.
- [ ] Replace in-memory rate limiting with a shared store such as Redis.
- [ ] Add OTP verification for mobile numbers.
- [ ] Record consent timestamp and policy version, not just booleans.
- [ ] Add logout invalidation or token revocation strategy for production.

## 5. Admin And API Surface

- [x] `/docs` is no longer public by default.
- [x] `/openapi.json` is no longer public by default.
- [x] `/docs/login` uses a branded themed login screen.
- [x] `/docs/logout` exists.
- [ ] Decide whether production should return `401` or `404` for unauthenticated docs/schema access.
- [ ] Add structured audit logging for admin docs access attempts.

## 6. Gameplay And Realtime

- [x] Question generation supports all configured operation and difficulty modes.
- [x] Division generation uses whole-number results.
- [x] Local practice mode works when live socket connection is unavailable.
- [x] Submit, Enter, and Skip work in local practice mode.
- [x] Round timer, streak, multiplier, and score are shown in the UI.
- [x] Results page renders final rankings and score summary.
- [~] WebSocket gameplay loop exists for live rooms.
- [~] WebSocket token validation happens when a token is supplied.
- [ ] Define and enforce a real guest/player identity model on WebSocket actions.
- [ ] Persist gameplay events server-side for leaderboard integrity.
- [ ] Add proper reconnect handling for dropped live sessions.
- [ ] Verify multiplayer behavior with more than one real client end to end.
- [ ] Enforce room size cap and room membership rules on the server.

## 7. Leaderboard, Incentives, And Profile

- [x] Daily leaderboard endpoint exists.
- [x] All-time leaderboard endpoint exists.
- [x] Signed-in users can fetch their own rank.
- [x] Public profile endpoint exists.
- [x] Signed-in users can fetch their own history.
- [x] Top-25 avatar incentive is represented in the UI and seeded data.
- [x] Weekly #1 badge incentive is represented in the UI and seeded data.
- [ ] Compute leaderboard incentives from real persisted ranking history.
- [ ] Add avatar upload validation/storage before allowing custom profile pictures.
- [ ] Add anti-cheat checks around score submission before incentives are considered trusted.

## 8. Validation And Abuse Prevention

- [x] Current answers are not exposed to the client in the public room payload.
- [x] Server-side answer checking exists for live gameplay.
- [~] Auth endpoints have basic rate limiting.
- [ ] Add rate limiting for room creation.
- [ ] Add rate limiting or throttling for answer submissions and skip spam.
- [ ] Replace raw `dict` request bodies with Pydantic request models.
- [ ] Add monitoring or alerts for suspicious score spikes, room spam, and auth abuse.

## 9. Frontend Quality

- [x] Navigation exists across the main app.
- [x] Login and register flows are visible.
- [x] Password show/hide exists.
- [x] Password strength meter exists.
- [x] Terms and Privacy pages link back into auth flow.
- [x] Leaderboard and Profile are real screens, not placeholders.
- [x] Guest users get clear messaging about saved identity and rewards.
- [ ] Add a clearer production-ready multiplayer state instead of relying on silent fallback where appropriate.
- [ ] Do a focused accessibility pass on keyboard flow, focus states, and contrast.
- [ ] Confirm mobile layout and numeric keyboard behavior across actual devices.

## 10. Operations And Release

- [x] Backend `/health` endpoint exists.
- [x] Basic websocket logging exists.
- [x] Backend Python compile check passes.
- [x] Frontend production build passes.
- [ ] Upgrade Node from `20.17.0` to `20.19+` or `22.12+`.
- [ ] Add production logging for auth failures, docs login attempts, and websocket disconnect patterns.
- [ ] Document rollback steps for backend, frontend, and database changes.
- [ ] Run a real end-to-end smoke test against the target production-like environment.

## 11. Release Gate

Do not call this production-ready until all of the following are true:

- [ ] `SECRET_KEY` and database credentials are rotated and stored securely.
- [ ] Alembic migrations replace startup schema creation.
- [ ] OTP or equivalent mobile verification is in place.
- [ ] Persistent gameplay records back leaderboard and badge awards.
- [ ] Shared rate limiting is in place.
- [ ] WebSocket identity and multiplayer integrity are hardened.
- [ ] At least one full end-to-end multiplayer round is verified outside the local fallback path.
