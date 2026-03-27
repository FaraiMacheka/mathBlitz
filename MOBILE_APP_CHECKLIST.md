# Math Blitz Mobile App Checklist

Updated for the current web app state on 2026-03-26.

Goal: convert the current Math Blitz web experience into a production-ready mobile app while preserving the guest-first game flow, account system, leaderboard incentives, and backend architecture.

Legend:
- `[ ]` not started
- `[~]` partially decided or needs product/technical confirmation
- `[x]` already available from the current web stack and can be reused

## 1. Product Direction

- [ ] Decide mobile target platforms for v1:
  - [ ] Android only
  - [ ] iOS only
  - [ ] both Android and iOS
- [ ] Decide whether v1 mobile is a wrapped web app, React Native app, Flutter app, or another native approach.
- [ ] Decide whether mobile should share the current backend unchanged or require mobile-specific endpoints.
- [ ] Confirm the launch scope for mobile:
  - [ ] guest-first play
  - [ ] mobile login/register
  - [ ] leaderboards
  - [ ] profile
  - [ ] results review
  - [ ] live multiplayer
- [ ] Decide whether offline/local practice mode should be an intentional mobile feature.

## 2. Recommended Technical Path

- [~] Choose the mobile stack.
- [ ] Recommended if staying closest to the current frontend team skills: React Native with Expo.
- [ ] Alternative if you want maximum code reuse quickly: Capacitor wrapper around the current Vite app.
- [ ] Alternative if you want a separate native UI stack: Flutter.
- [ ] Document the final choice and why.

## 3. Reuse Audit

- [x] FastAPI backend can be reused.
- [x] PostgreSQL models and auth concepts can be reused.
- [x] Leaderboard, profile, and results business logic can be reused.
- [x] Mobile-number auth flow can be reused conceptually.
- [x] WebSocket gameplay flow can be reused conceptually.
- [ ] Audit which frontend logic can move into shared utilities.
- [ ] Separate reusable game logic from browser-specific UI code.
- [ ] Extract question/result/status formatting helpers into portable modules if staying in the React ecosystem.

## 4. App Architecture

- [ ] Create the mobile app project scaffold.
- [ ] Define app folder structure for screens, components, state, hooks, API, and assets.
- [ ] Decide whether auth and game state stay in Zustand-like stores or move to a mobile-specific state layer.
- [ ] Add environment handling for dev, staging, and production mobile builds.
- [ ] Decide how mobile builds point to API and WebSocket environments.

## 5. Navigation And Screen Mapping

- [ ] Map current web routes into mobile screens:
  - [ ] Game
  - [ ] Results
  - [ ] Leaderboard
  - [ ] Profile
  - [ ] Login
  - [ ] Register
  - [ ] Terms
  - [ ] Privacy
- [ ] Choose mobile navigation pattern:
  - [ ] bottom tabs
  - [ ] stack navigation
  - [ ] hybrid tabs + stack
- [ ] Define first-launch flow.
- [ ] Keep the current guest-first “play immediately” experience on app open.

## 6. Gameplay UX For Mobile

- [ ] Design the main game screen for portrait mode.
- [ ] Decide whether landscape mode is supported or intentionally limited.
- [ ] Make answer input comfortable for thumbs and numeric keypad use.
- [ ] Ensure `Submit` and `Skip` are reachable one-handed.
- [ ] Redesign timer, streak, and score cards for smaller screens.
- [ ] Confirm countdown visibility and urgency on small displays.
- [ ] Make incorrect-answer feedback readable without blocking the next question flow.
- [ ] Rework leaderboard/profile/results layouts for mobile-first spacing.

## 7. Auth And Identity On Mobile

- [ ] Store auth tokens securely using platform-secure storage.
- [ ] Replace browser `localStorage` assumptions with secure device storage.
- [ ] Confirm mobile-number login/register form UX.
- [ ] Add country/region-aware phone number input if needed.
- [ ] Plan OTP verification for mobile numbers before release.
- [ ] Persist consent capture and account state cleanly across reinstalls/logouts.

## 8. Backend And API Compatibility

- [x] Current REST endpoints already support app-based clients.
- [x] Current WebSocket endpoint already supports app-based clients conceptually.
- [ ] Test mobile client connectivity to `/api/v1` from emulator and physical devices.
- [ ] Test mobile WebSocket stability from emulator and physical devices.
- [ ] Confirm CORS is irrelevant or correctly handled for the chosen mobile stack.
- [ ] Add versioning expectations between mobile app releases and backend changes.

## 9. Realtime And Session Reliability

- [ ] Handle app backgrounding during an active round.
- [ ] Decide what happens if the app is minimized mid-game.
- [ ] Decide reconnect behavior for dropped mobile networks.
- [ ] Decide whether a round resumes, ends, or falls back to local mode after disconnect.
- [ ] Handle switching between Wi-Fi and mobile data during gameplay.
- [ ] Add heartbeat/reconnect strategy for mobile WebSocket sessions.

## 10. Device Features

- [ ] Decide whether to use push notifications.
- [ ] Decide whether to use vibration/haptics for correct answers, countdown, and game over.
- [ ] Decide whether to use sound effects or music.
- [ ] Add app icon and splash screen assets.
- [ ] Add deep links if leaderboard/profile sharing is planned.

## 11. Security For Mobile

- [ ] Use secure token storage.
- [ ] Do not expose secrets in the mobile bundle.
- [ ] Keep admin docs routes inaccessible from the mobile app UI.
- [ ] Add OTP verification before treating mobile identities as trusted.
- [ ] Add certificate pinning only if truly needed after backend stabilizes.
- [ ] Keep rate limiting and abuse monitoring in place for mobile traffic.
- [ ] Confirm release builds do not log sensitive auth or gameplay data.

## 12. Store Readiness

- [ ] Decide whether the app is internal-only, beta-distributed, or public store-released.
- [ ] Prepare Play Store listing assets.
- [ ] Prepare App Store listing assets if iOS is included.
- [ ] Write privacy policy text that covers mobile data use.
- [ ] Confirm Terms and Privacy screens are mobile-readable.
- [ ] Review platform policy requirements for account creation and data deletion.

## 13. QA And Device Testing

- [ ] Test on low-end Android devices.
- [ ] Test on modern Android devices.
- [ ] Test on iPhone devices if iOS is included.
- [ ] Test portrait layouts across small and large screens.
- [ ] Test auth flows on real devices.
- [ ] Test guest play on fresh install.
- [ ] Test results, leaderboard, and profile screens on device.
- [ ] Test poor network conditions.
- [ ] Test background/foreground transitions during a round.
- [ ] Test app cold start speed.

## 14. Analytics And Operations

- [ ] Decide mobile success metrics:
  - [ ] installs
  - [ ] first game started
  - [ ] completed rounds
  - [ ] registration conversion
  - [ ] day-1 retention
- [ ] Add crash reporting for mobile builds.
- [ ] Add client analytics if product metrics matter.
- [ ] Add mobile-specific logging around socket disconnects and auth failures.

## 15. Release Gate

Do not ship the mobile app publicly until all of the following are true:

- [ ] chosen mobile stack is finalized
- [ ] secure token storage is implemented
- [ ] OTP plan is implemented or explicitly deferred with accepted risk
- [ ] gameplay is comfortable on real devices
- [ ] reconnect/background behavior is acceptable
- [ ] leaderboard/profile/results all feel mobile-native
- [ ] backend compatibility is verified from real devices
- [ ] release builds are tested end to end

## Suggested First Build Scope

If you want the fastest path to a useful mobile version, target this first:

- [ ] Android-first build
- [ ] guest-first gameplay on app launch
- [ ] local practice mode
- [ ] login/register
- [ ] leaderboard
- [ ] profile
- [ ] results with incorrect-answer review
- [ ] defer hardened live multiplayer reconnect behavior to the next milestone
