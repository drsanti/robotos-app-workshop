# 15 — Smart Device Management (Capstone)

## 1. Project Overview

Combine telemetry streaming, capability-aware UI, LED/LCD/Audio actuation, parameter tuning, AI event automation, and SQLite logging into one unified capstone console.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Integrate all full-stack patterns from Labs 01–14 into a single coherent architecture.
- Complete the capstone UI integration (`components/capstone-dashboard.tsx`) connecting live state, controls, and persisted logs.
- Verify end-to-end hardware control + telemetry + persistence on `WS28P` or `ES3C28P`.

## 2. Core Concepts & Theory

### Production Full-Stack IoT Architecture
A complete device management console balances four concurrent concerns:
1. **Live Telemetry Plane (WS):** Low-latency sensor & AI event streaming.
2. **Command Plane (REST + Ack):** Bounded, validated actuation (`/api/led`, `/api/lcd`, `/api/audio`, `/api/param`) with confirmed shadow state.
3. **Automation Plane:** Rule engine reacting to `ClassificationEvent` frames with cooldowns.
4. **Persistence Plane (SQLite WAL):** Durable audit trail of telemetry and command/alert history.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   WS + REST      ┌──────────────────┐
│ ESP32-S3 Board   │ ◄──────────────► │   gateway.ts    │ ◄──────────────► │capstone-dashboard│
│ (Sensors+AI+Act) │  Full Protocol   │ (Hub + Rules)   │                  │ (All-in-One UI)  │
└──────────────────┘                  └────────┬────────┘                  └──────────────────┘
                                               │ WAL
                                               ▼
                                      ┌─────────────────┐
                                      │ capstone-db.ts  │
                                      │ (node:sqlite)   │
                                      └─────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts         capstone-db.ts       capstone-dashboard
   |                  |                    |                      |
   |-- Telemetry/AI ->|-- INSERT --------->|                      |
   |                  |-- WS push ------------------------------->|
   |                  |<- POST /api/led|audio|param --------------|
   |<- Cmd -----------|                    |                      |
   |-- CmdAck ------->|------------------>|---------------------->|
```

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/15-smart-device-management` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\15-smart-device-management   # (macOS/Linux: cd projects/15-smart-device-management)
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
cd projects\15-smart-device-management
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/15-smart-device-management` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `gateway.ts` & `lib/capstone-db.ts`: Unified gateway hub with SQLite WAL persistence.
- `app/api/*`: Dedicated routes for `device`, `led`, `lcd`, `audio`, `param`, and `logs`.
- `components/capstone-dashboard.tsx`: Complete operator console.

## 6. Expected Behavior & Output

- `http://127.0.0.1:3000` provides a single full-stack console to monitor sensors/AI, control LED/LCD/audio, tune parameters, and inspect persisted SQLite logs.

## 7. Hands-On Experiments

- Test all four planes in one session: watch live telemetry, trigger an LED/audio command, update a parameter, and verify the session log in SQLite.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/15-smart-device-management` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
