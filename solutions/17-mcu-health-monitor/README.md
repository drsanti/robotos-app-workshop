# MCU Health Monitor

Both boards. Study per-stream freshness, estimated arrival rate, and connection diagnostics.

After root setup, doctor and bridge startup, open this folder and run pnpm dev. Open http://127.0.0.1:3000 (exact host for WebSocket origin). Gateway runs on 3001; stop it before another lab. The actual SDK, canonical schemas and native library are required. No synthetic fallback. This is a complete read-only reference source for the lesson, not yet a verified participant release. Student task: make a small application-code change as described below and compare the real result with Inspector.

Change the freshness threshold in components/health.tsx, unplug/reconnect the board and observe last-known versus recent data. Compare with robotos ui. Rate is received messages, not MCU internal load.

Hardware/build/browser verification pending. See docs/STATUS.md.
