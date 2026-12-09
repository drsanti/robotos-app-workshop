# Real-time Sensor Charts

Both boards. Study WebSocket hooks, bounded sensor chart history and real sensor units.

After root setup, doctor and bridge startup, open this folder and run pnpm dev. Open http://127.0.0.1:3000 (exact host for WebSocket origin). Gateway runs on 3001; stop it before another lab. The actual SDK, canonical schemas and native library are required. No synthetic fallback. This is a complete read-only reference source for the lesson, not yet a verified participant release. Student task: make a small application-code change as described below and compare the real result with Inspector.

Inspect components/sensor-charts.tsx and extend the chart or its units. Move WS28P or speak near ES3C28P (mic telemetry must be enabled using the existing verified reference settings). Chart plots real UI snapshots, not raw-rate acquisition.

Hardware/build/browser verification pending. See docs/STATUS.md.
