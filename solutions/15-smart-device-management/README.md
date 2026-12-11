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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/15-smart-device-management`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/15-smart-device-management`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/15-smart-device-management` (student starter is in `projects/15-smart-device-management`).

### Windows (PowerShell)
```powershell
cd solutions/15-smart-device-management
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/15-smart-device-management
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `15-smart-device-management`. Compare it with `projects/15-smart-device-management` if you get stuck.

- **Key solution target:** `components/capstone-dashboard.tsx` (`TODO(student)` around line 13: wire up the unified live telemetry, control panels, and SQLite log view) (completed)

- `gateway.ts` & `lib/capstone-db.ts`: Unified gateway hub with SQLite WAL persistence.
- `app/api/*`: Dedicated routes for `device`, `led`, `lcd`, `audio`, `param`, and `logs`.
- `components/capstone-dashboard.tsx`: Complete operator console.

## 7. Expected Behavior & Output

- `http://127.0.0.1:3000` provides a single full-stack console to monitor sensors/AI, control LED/LCD/audio, tune parameters, and inspect persisted SQLite logs.

## 8. Hands-On Experiments

- Test all four planes in one session: watch live telemetry, trigger an LED/audio command, update a parameter, and verify the session log in SQLite.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
