# 13 — Sensor Data Logger

## 1. Project Overview

Persist live hardware telemetry into an embedded SQLite database (`node:sqlite` in WAL mode) and export recorded sessions as CSV/JSON.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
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

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/13-sensor-data-logger` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\13-sensor-data-logger   # (macOS/Linux: cd projects/13-sensor-data-logger)
pnpm dev
```

- **What `pnpm dev` does automatically (`tools/run-lab.mjs`):**
  1. Loads `.host-bundle` environment variables (`ROBOTOS_SDK_ENTRY`, `ROBOTOS_INTERFACES`, `ROBOTOS_FFI_LIB`, and `PATH`).
  2. Auto-detects your connected ESP32-S3 board and starts `serial-bridge --port auto --cmd-topic all` on `tcp/127.0.0.1:7447` (or reuses an already-running bridge). *(Set `$env:ROBOTOS_PORT="COM17"` if you have multiple boards plugged in.)*
  3. Starts this lab: starts `gateway.ts` on `:3001` and the Next.js UI on `http://127.0.0.1:3000`.
- **What you should see:** `[bridge] serial-bridge: COMx @ 921600 baud`, `Gateway http://127.0.0.1:3001`, and `Ready` — then open **`http://127.0.0.1:3000`** in your browser.
- **To stop:** Press `Ctrl+C` once — `run-lab.mjs` cleanly stops both the app and `serial-bridge`.

### (Optional) Inspect Live Mesh Traffic in a Second Terminal

```powershell
cd projects\13-sensor-data-logger
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/13-sensor-data-logger` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `lib/db.ts`: Initializes `node:sqlite` database, enables WAL mode, and provides insert/query/export helpers.
- `app/api/logger/route.ts` & `app/api/export/route.ts`: Controls recording state and streams CSV/JSON downloads.
- `components/logger-panel.tsx`: Start/Stop controls, row counter, and export buttons.

## 6. Expected Behavior & Output

- Clicking **Start Logging** increments the stored sample count in real time; **Export CSV/JSON** downloads real recorded board telemetry.

## 7. Hands-On Experiments

- Record 10 seconds of tilting `ws28p`, export CSV, and inspect the timestamps and `ax, ay, az` columns.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/13-sensor-data-logger` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
