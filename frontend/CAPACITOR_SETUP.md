# Capacitor Scaffold Notes

This branch prepares Math Blitz for the fastest web-to-mobile path using Capacitor.

## What is already scaffolded
- `frontend/capacitor.config.json`
- mobile-safe Vite asset base in `frontend/vite.config.js`
- Capacitor helper scripts in `frontend/package.json`

## Next commands
Run these from `C:\mathblitz\frontend`:

```powershell
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android --save-dev
npx cap add android
npm run build:mobile
npm run cap:sync
npm run cap:open:android
```

## Notes
- The current web build is the source for the mobile shell.
- API and WebSocket URLs should point at a reachable backend from the emulator or real device.
- After the Android shell is created, the next work is responsive mobile polish, secure token storage, and device testing.
