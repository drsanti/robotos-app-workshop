# 13 · Sensor Data Logger

Bounded SQLite (`node:sqlite` WAL mode, max 5,000 rows) logger that persists real telemetry snapshots (`imu`, `mic` levels, `battery`, `ai` metadata) with start/stop/sample/clear actions. Never persists raw PCM speech.

## Run
```sh
pnpm dev
```
Open `http://127.0.0.1:3000`.
