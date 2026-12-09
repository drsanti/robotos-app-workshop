# Device REST API

Both boards. Study Next Route Handlers, gateway error handling and JSON snapshots.

After root setup, doctor and bridge startup, open this folder and run pnpm dev. Open http://127.0.0.1:3000 (exact host for WebSocket origin). Gateway runs on 3001; stop it before another lab. The actual SDK, canonical schemas and native library are required. No synthetic fallback. This is a complete read-only reference source for the lesson, not yet a verified participant release. Student task: make a small application-code change as described below and compare the real result with Inspector.

Implement an additional validated field in app/api/device/route.ts. Inspect GET /api/device and the response status when the gateway is stopped.

Hardware/build/browser verification pending. See docs/STATUS.md.
