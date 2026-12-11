# 15 — Smart Device Management (Capstone)

## 1. Project Overview

Combine telemetry streaming, capability-aware UI, LED/LCD/Audio actuation, parameter tuning, AI event automation, and SQLite logging into one unified capstone console.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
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

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **reference solution** in `solutions/15-smart-device-management` (the student starter is in `projects/15-smart-device-management`).

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - **Every new terminal** must load `setup-env` first so `ROBOTOS_*`, `serial-bridge`, and `robotos` are available.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
cd <repo-root>
pnpm install
```

### Step 2 — Terminal 1: Start `serial-bridge` (Keep Running)

Replace `COM17` (Windows) or `/dev/cu.usbmodem*` (macOS/Linux) with your board's actual serial port.

**Windows (PowerShell):**
```powershell
cd solutions\15-smart-device-management
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/15-smart-device-management
source ../../tools/setup-env.example.sh
export ROBOTOS_LISTEN="tcp/127.0.0.1:7447"
unset ROBOTOS_CONNECT
serial-bridge --port /dev/cu.usbmodem* --cmd-topic all
```

### Step 3 — Terminal 2: Verify Environment & Run This Lab

**Windows (PowerShell):**
```powershell
cd solutions\15-smart-device-management
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/15-smart-device-management
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd solutions\15-smart-device-management
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# If port 4789 is already in use, open http://127.0.0.1:4789 or run: robotos ui --port 4790
```

- Press `Ctrl+C` in **Terminal 2** to stop this lab before switching to another project (`serial-bridge` in Terminal 1 can stay running).

## 5. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `15-smart-device-management`. Compare it with `projects/15-smart-device-management` if you get stuck.

- **Key solution target:** `components/capstone-dashboard.tsx` (`TODO(student)` around line 13: wire up the unified live telemetry, control panels, and SQLite log view) (completed)

- `gateway.ts` & `lib/capstone-db.ts`: Unified gateway hub with SQLite WAL persistence.
- `app/api/*`: Dedicated routes for `device`, `led`, `lcd`, `audio`, `param`, and `logs`.
- `components/capstone-dashboard.tsx`: Complete operator console.

## 6. Expected Behavior & Output

- `http://127.0.0.1:3000` provides a single full-stack console to monitor sensors/AI, control LED/LCD/audio, tune parameters, and inspect persisted SQLite logs.

## 7. Hands-On Experiments

- Test all four planes in one session: watch live telemetry, trigger an LED/audio command, update a parameter, and verify the session log in SQLite.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `solutions/15-smart-device-management` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
