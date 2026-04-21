# Math Blitz Go-Live Checklist

Derived from:
- `mathblitz_tech_spec.html`
- `mathblitz_game.html`

This checklist is based on the documented product scope for Math Blitz v1.0.0:
- Browser-based real-time multiplayer math game
- 60-second rounds
- Up to 8 players per room
- React 18 + Vite frontend
- FastAPI + WebSockets backend
- PostgreSQL 15 database
- JWT auth, bcrypt, leaderboards, XP, and profiles

## Current Readiness Snapshot

Based on the current repository state in `frontend/` and `backend/`, Math Blitz is **not ready for a public market launch yet**. It is closer to an internal demo or controlled pilot.

### Current launch recommendation

- `No-Go` for public launch
- `Go` for internal demo
- `Go` for closed alpha with friendly testers if expectations are managed

### Highest-priority blockers in the current codebase

- [ ] Real multiplayer state is still held in memory inside `backend/app/services/game_engine.py`, so rooms and active sessions are lost on restart.
- [ ] Completed game results are not persisted back to PostgreSQL for real leaderboard, XP, badge, or history updates.
- [ ] Backend startup still auto-creates tables and seeds demo users in `backend/app/main.py`, which is not production-safe behavior.
- [ ] There are no visible automated test suites for critical auth, gameplay, results, or leaderboard flows.
- [ ] WebSocket gameplay does not yet model robust production player/session handling for reconnects, disconnect recovery, and multi-instance hosting.
- [ ] Frontend build/test verification is not yet part of a repeatable CI release gate.

### Recommended path before public release

1. Replace in-memory match/session handling with persisted or shared realtime state.
2. Persist completed rounds, player outcomes, XP changes, leaderboard updates, and score history.
3. Add backend and frontend automated tests for launch-critical flows.
4. Separate local seed/bootstrap behavior from production startup.
5. Add production observability, abuse monitoring, and deployment runbooks.
6. Run staged QA for guest play, registered play, results, reconnects, and invalid-room flows.

### Suggested release stages

#### Stage 1: Internal demo

- [ ] Team can register, login, create a room, complete a round, and view results manually.
- [ ] Known prototype limitations are documented and accepted.

#### Stage 2: Closed alpha

- [ ] Persistent game outcomes and leaderboard updates are implemented.
- [ ] Basic automated tests cover auth, gameplay, and results.
- [ ] Production-like staging environment is available.

#### Stage 3: Public launch

- [ ] All blocker items above are closed.
- [ ] Operational monitoring, rollback, and support paths are in place.
- [ ] Launch-day smoke tests pass in production.

## 1. Scope Freeze

- [ ] Confirm the launch scope matches the spec and mockup.
- [ ] Confirm the supported game modes for launch: solo, multiplayer, or both.
- [ ] Confirm supported operations at launch: `add`, `sub`, `mul`, `div`, `mixed`.
- [ ] Confirm supported difficulty levels at launch: `easy`, `medium`, `hard`, `extreme`.
- [ ] Confirm multiplayer room size cap is enforced at `8` players.
- [ ] Confirm round duration is fixed at `60` seconds everywhere in code and UI.
- [ ] Confirm launch-critical pages exist and are reachable:
  - [ ] `/`
  - [ ] `/game/:roomCode`
  - [ ] `/results/:id`
  - [ ] `/leaderboard`
  - [ ] `/profile/:user`
  - [ ] `/login`
  - [ ] `/register`

## 2. Environment And Secrets

- [ ] Production backend environment variables are defined:
  - [ ] `DATABASE_URL`
  - [ ] `SECRET_KEY`
  - [ ] `ACCESS_TOKEN_EXPIRE_MINUTES`
  - [ ] `CORS_ORIGINS`
  - [ ] `BCRYPT_ROUNDS`
- [ ] Production frontend environment variables are defined:
  - [ ] `VITE_API_URL`
  - [ ] `VITE_WS_URL`
- [ ] `SECRET_KEY` is strong, unique, and not reused from development.
- [ ] Production URLs point to public HTTPS and WSS endpoints, not localhost.
- [ ] Secrets are stored in deployment platform secret managers, not committed to the repo.
- [ ] Separate dev, staging, and prod configuration values exist if multiple environments are used.

## 3. Infrastructure And Deployment

- [ ] Frontend hosting is selected and configured.
- [ ] Backend hosting is selected and configured.
- [ ] PostgreSQL production instance is provisioned.
- [ ] Backend can connect to the production database from the deployed environment.
- [ ] TLS/HTTPS is enabled for the frontend.
- [ ] Secure WebSocket transport (`wss://`) is enabled in production.
- [ ] API base paths are routed correctly, including `/api/v1`.
- [ ] WebSocket route is reachable in production at `/ws/game/{room_code}`.
- [ ] Deployment rollback path is documented and tested.
- [ ] Domain and DNS records are configured if custom domains are used.

## 4. Database Readiness

- [ ] All required tables exist for users, sessions, and scores.
- [ ] UUID primary keys are configured as designed.
- [ ] UTC timestamps are used consistently.
- [ ] All migrations run cleanly in a fresh production-like environment.
- [ ] Indexes for leaderboard and session lookups are present.
- [ ] Seed or bootstrap steps are documented if the app requires initial data.
- [ ] Backup and restore process is defined for PostgreSQL.

## 5. Backend API Readiness

- [ ] Auth endpoints work end-to-end:
  - [ ] `POST /api/v1/auth/register`
  - [ ] `POST /api/v1/auth/login`
  - [ ] `GET /api/v1/auth/me`
- [ ] Game endpoints work end-to-end:
  - [ ] `POST /api/v1/game/create`
  - [ ] `GET /api/v1/game/join/{room_code}`
  - [ ] `GET /api/v1/game/session/{session_id}`
- [ ] Leaderboard endpoints work end-to-end:
  - [ ] `GET /api/v1/leaderboard/daily`
  - [ ] `GET /api/v1/leaderboard/all-time`
  - [ ] `GET /api/v1/leaderboard/me/rank`
- [ ] Profile endpoints work end-to-end:
  - [ ] `GET /api/v1/profile/{username}`
  - [ ] `GET /api/v1/profile/me/history`
- [ ] FastAPI `/docs` is available or intentionally disabled in production.
- [ ] Protected endpoints reject missing or invalid JWTs correctly.
- [ ] Validation errors return stable, user-safe API responses.

## 6. WebSocket And Realtime Readiness

- [ ] JWT authentication on WebSocket connect is enforced.
- [ ] Invalid WebSocket tokens are rejected with the expected close behavior.
- [ ] Room join flow works from REST validation into WebSocket connection.
- [ ] Client-to-server events are implemented and validated:
  - [ ] `player_ready`
  - [ ] `submit_answer`
  - [ ] `request_next`
- [ ] Server-to-client events are implemented and handled:
  - [ ] `game_starting`
  - [ ] `new_question`
  - [ ] `answer_result`
  - [ ] `score_update`
  - [ ] `timer_tick`
  - [ ] `game_over`
  - [ ] `player_joined`
  - [ ] `player_left`
- [ ] Server remains the source of truth for the game timer.
- [ ] Score updates broadcast correctly to all players in the room.
- [ ] Each player receives their own generated question flow correctly.
- [ ] Disconnect handling is implemented and tested.
- [ ] Reconnect behavior is defined and tested, or explicitly deferred from launch scope.

## 7. Core Game Logic

- [ ] Question generation works for every operation and difficulty combination.
- [ ] Subtraction never generates negative answers if that is still a requirement.
- [ ] Division only generates whole-number results.
- [ ] Mixed mode rotates through all supported operations correctly.
- [ ] Correct answers award points according to the scoring rules.
- [ ] Streak multipliers apply correctly at:
  - [ ] `5-9`
  - [ ] `10-19`
  - [ ] `20+`
- [ ] Wrong answers reset streaks and award zero points.
- [ ] XP awards work for correct answers and game wins.
- [ ] Final rankings are correct at game end.
- [ ] Session results persist correctly for post-game views and leaderboards.

## 8. Frontend And UX Readiness

- [ ] Lobby flow supports create room and join room.
- [ ] Ready-state UX works clearly in multiplayer lobbies.
- [ ] Game screen shows:
  - [ ] current question
  - [ ] answer input
  - [ ] timer
  - [ ] live scoreboard
  - [ ] streak counter
  - [ ] score
  - [ ] stats panel or equivalent
- [ ] Results screen shows final score, ranking, and replay path.
- [ ] Leaderboard page shows daily and all-time rankings.
- [ ] Profile page shows XP, level, stats, and history.
- [ ] Answer input auto-focuses on mount and after each answer.
- [ ] Enter key submission works reliably.
- [ ] Mobile numeric keyboard behavior is acceptable.
- [ ] Timer color transitions work at the documented thresholds:
  - [ ] green to amber at `20s`
  - [ ] amber to red at `10s`
  - [ ] pulse behavior at `5s`
- [ ] Scoreboard updates live and highlights the current player.
- [ ] The current game state resets cleanly between matches.

## 9. Security And Abuse Prevention

- [ ] Passwords are hashed with bcrypt using the intended work factor.
- [ ] Passwords are never logged or exposed in responses.
- [ ] JWT expiry is enforced.
- [ ] JWT verification happens on every protected API request.
- [ ] JWT verification happens before WebSocket upgrade completion.
- [ ] CORS is locked down to the production frontend origin.
- [ ] Input validation is enforced with Pydantic or equivalent schema validation.
- [ ] Answer validation happens server-side only.
- [ ] Correct answers are never sent to the client before submission.
- [ ] Question IDs are single-use per player session if that anti-cheat behavior is implemented.
- [ ] Rate limiting is in place for:
  - [ ] login attempts
  - [ ] answer submissions
  - [ ] room creation
- [ ] Abuse and cheating scenarios have at least basic monitoring or logging.

## 10. Performance And Reliability

- [ ] Multiplayer games are tested with the target room size under realistic latency.
- [ ] Timer drift between clients stays within an acceptable range.
- [ ] Scoreboard update frequency does not overload clients or server.
- [ ] The backend behaves correctly under concurrent answer submissions.
- [ ] WebSocket connection cleanup works when players leave.
- [ ] Long-running rooms do not leak memory or stale connections.
- [ ] Slow database queries for leaderboards or profile history are identified and addressed.

## 11. Observability And Operations

- [ ] Backend application logs are available in production.
- [ ] WebSocket connect/disconnect events are logged.
- [ ] Auth failures and rate-limit hits are logged.
- [ ] Unhandled backend exceptions are captured.
- [ ] Frontend runtime errors are captured or at least surfaced in a usable way.
- [ ] Basic health check endpoint exists for the backend.
- [ ] A simple manual runbook exists for common incidents:
  - [ ] backend down
  - [ ] database unavailable
  - [ ] websocket failures
  - [ ] bad deploy rollback

## 12. QA And Release Validation

- [ ] Happy-path signup, login, create room, play game, view results, and view leaderboard all pass.
- [ ] Two-player and multi-player manual tests pass.
- [ ] Solo mode passes if included in launch.
- [ ] Invalid room code flow shows a clear error.
- [ ] Expired or invalid token flow redirects or fails gracefully.
- [ ] Mid-game player disconnect behavior is acceptable.
- [ ] Browser coverage is verified for the launch target browsers.
- [ ] Mobile responsiveness is verified for the launch target devices.
- [ ] Basic accessibility pass is complete:
  - [ ] focus visibility
  - [ ] keyboard navigation
  - [ ] readable contrast
  - [ ] clear status feedback
- [ ] Copy and labels are consistent with the game terminology in the spec.

## 13. Product And Business Readiness

- [ ] A concise landing-page value proposition is present.
- [ ] Terms, privacy, or any required legal pages are included if needed for public launch.
- [ ] Support contact path exists.
- [ ] Analytics plan is defined if launch metrics matter.
- [ ] Success metrics for launch week are agreed:
  - [ ] signups
  - [ ] completed games
  - [ ] average session length
  - [ ] retention or replay rate

## 14. Launch Day

- [ ] Production environment variables are re-verified before deploy.
- [ ] Final database migration is applied.
- [ ] Smoke test passes in production after deployment.
- [ ] Signup and login pass in production.
- [ ] Game creation and room joining pass in production.
- [ ] WebSocket game loop completes in production.
- [ ] Leaderboard updates appear correctly in production.
- [ ] Monitoring dashboards and logs are open during launch.
- [ ] Rollback owner and decision criteria are agreed before release.

## 15. Post-Launch

- [ ] Review errors, disconnects, and failed sessions in the first 24 hours.
- [ ] Review leaderboard integrity and duplicate-score anomalies.
- [ ] Review cheat or spam patterns.
- [ ] Gather first-user feedback on difficulty, pacing, and clarity.
- [ ] Prioritize fixes for reconnects, balance, and UX friction.
- [ ] Convert any deferred launch items into a tracked backlog.

## Suggested Exit Criteria

Use these as a practical minimum before calling the product live:

- [ ] All launch-scope flows pass in production.
- [ ] No blocker bugs remain in auth, matchmaking/lobby, gameplay, or results.
- [ ] Database migrations and rollback path are verified.
- [ ] Production secrets and CORS are correct.
- [ ] WebSocket stability is acceptable under expected launch traffic.
- [ ] At least one full multiplayer round is tested successfully in production.
