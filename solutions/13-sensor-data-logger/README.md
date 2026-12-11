# 13 — Sensor Data Logger

## 1. Project Overview

Persist live hardware telemetry into an embedded SQLite database (`node:sqlite` in WAL mode) and export recorded sessions as CSV/JSON.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Use Node.js built-in `node:sqlite` with Write-Ahead Logging (`PRAGMA journal_mode = WAL`) for concurrent reads and writes.
- Start/stop recording cleanly from Next.js (`POST /api/logger`) without blocking the WebSocket telemetry stream.
- Export time-stamped samples via `GET /api/export`.

## 2. Core Concepts & Theory

### Embedded SQLite WAL Mode for Real-Time Telemetry
Storing 20–50 Hz sensor frames in a flat JSON file requires rewriting the whole file or risking corruption on crash:
- **SQLite WAL Mode:** Allows Next.js API routes (`GET /api/export`) to read snapshots concurrently while `gateway.ts` appends telemetry rows, without reader/writer lock contention.
- **Session Control:** Toggling logging on/off explicitly lets participants capture clean datasets for specific experiments without filling disk indefinitely.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   INSERT (WAL)   ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   gateway.ts    │ ───────────────► │ db.ts            │
│ (IMU / Audio)    │                  │                 │                  │ (node:sqlite)    │
└──────────────────┘                  └─────────────────┘                  └────────┬─────────┘
                                                                                  │ /api/export
                                                                                  ▼
                                                                         ┌──────────────────┐
                                                                         │ logger-panel.tsx │
                                                                         │ (CSV / JSON)     │
                                                                         └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts           db.ts (SQLite)       logger-panel.tsx
   |                  |                      |                     |
   |-- Telemetry ---->| (if logging on)      |                     |
   |                  |-- INSERT sample ---->|                     |
   |                  |                      |<- GET /api/export --|
   |                  |                      |-- CSV / JSON ------>|
```

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/13-sensor-data-logger`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/13-sensor-data-logger`, and install dependencies once from the repository root:
   ```bash
   pnpm --dir ../.. install
   ```
2. Load the ROBOTOS host environment variables from inside this project folder:
   - **Windows PowerShell:** `. ..\..\tools\setup-env.ps1` *(auto-configures `.host-bundle` paths and adds `serial-bridge` / `robotos` to `PATH`)*
   - **macOS / Linux:** `source ../../tools/setup-env.example.sh` *(after editing local paths)*
3. Verify the environment and start `serial-bridge` in a separate terminal (close any other serial monitor or Studio session using the COM/tty port):
   ```bash
   pnpm --dir ../.. run doctor
   ```
4. *(Optional)* Inspect live mesh traffic in parallel:
   ```bash
   robotos ui --port 4789
   ```

## 5. How to Run

> Running the **reference solution** in `solutions/13-sensor-data-logger` (student starter is in `projects/13-sensor-data-logger`).

### Windows (PowerShell)
```powershell
cd solutions/13-sensor-data-logger
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/13-sensor-data-logger
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `lib/db.ts`: Initializes `node:sqlite` database, enables WAL mode, and provides insert/query/export helpers.
- `app/api/logger/route.ts` & `app/api/export/route.ts`: Controls recording state and streams CSV/JSON downloads.
- `components/logger-panel.tsx`: Start/Stop controls, row counter, and export buttons.

## 7. Expected Behavior & Output

- Clicking **Start Logging** increments the stored sample count in real time; **Export CSV/JSON** downloads real recorded board telemetry.

## 8. Hands-On Experiments

- Record 10 seconds of tilting `ws28p`, export CSV, and inspect the timestamps and `ax, ay, az` columns.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
