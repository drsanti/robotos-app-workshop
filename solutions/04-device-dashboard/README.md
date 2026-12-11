# 04 — Device Dashboard

## 1. Project Overview

Build a real-time, capability-aware Next.js 16 + React 19 dashboard that combines REST hydration with live WebSocket telemetry updates.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Hydrate initial UI state via REST or WS snapshot and apply live WebSocket deltas via a custom React hook (`use-telemetry.ts`).
- Render capability-aware UI cards so `ws28p` shows IMU metrics and `es3c28p` shows audio metrics cleanly.
- Handle Next.js Hot Module Replacement (HMR) without leaking duplicate WebSocket connections.

## 2. Core Concepts & Theory

### Hybrid REST + WebSocket State in React 19
Modern real-time dashboards combine two transport patterns for reliability:
- **Initial Snapshot + Live Delta:** On mount, `use-telemetry.ts` fetches the current snapshot and opens a WebSocket to `:3001`. Incoming messages merge into React state without full-page reloads.
- **HMR & Effect Cleanup:** In React 19 Strict Mode and Next.js development HMR, `useEffect` mounts, unmounts, and remounts. Returning a cleanup function that calls `ws.close()` prevents duplicate listeners and phantom telemetry.
- **Capability Gating:** Render explicit `"N/A (not supported on board)"` states when a capability bit is `0` rather than hiding or faking data.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   WS (:3001)     ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   gateway.ts    │ ◄──────────────► │ use-telemetry.ts │
│ + serial-bridge  │                  │                 │   + /api/device  │ (React 19 Hook)  │
└──────────────────┘                  └─────────────────┘                  └────────┬─────────┘
                                                                                  │
                                                                                  ▼
                                                                         ┌──────────────────┐
                                                                         │  device-cards    │
                                                                         │ (Caps-Aware UI)  │
                                                                         └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts         use-telemetry.ts       device-cards.tsx
   |                  |                     |                      |
   |                  |<- WS subscribe -----|                      |
   |                  |-- snapshot -------->|-- state update ----->|
   |-- Imu / Audio -->|                     |                      |
   |                  |-- live delta ------>|-- merge state ------>| (live UI)
```

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/04-device-dashboard`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/04-device-dashboard`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/04-device-dashboard` (student starter is in `projects/04-device-dashboard`).

### Windows (PowerShell)
```powershell
cd solutions/04-device-dashboard
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/04-device-dashboard
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `04-device-dashboard`. Compare it with `projects/04-device-dashboard` if you get stuck.

- **Key solution target:** `components/device-cards.tsx` (`TODO(student)` around line 16: render capability-aware telemetry cards for IMU / Audio / Battery) (completed)

- `gateway.ts`: Dual REST/WS telemetry gateway.
- `hooks/use-telemetry.ts`: Manages WebSocket lifecycle, reconnects, and React state.
- `components/device-cards.tsx`: Displays `BoardInfo`, `BatteryStatus`, and board-specific sensor cards.

## 7. Expected Behavior & Output

- `http://127.0.0.1:3000` shows a live Tailwind CSS 4 dashboard updating smoothly as you tilt `ws28p` or speak near `es3c28p`.

## 8. Hands-On Experiments

- Edit a label in `components/device-cards.tsx` while the app is running to verify Next.js HMR reconnects cleanly.
- Switch boards (`ws28p` ↔ `es3c28p`) and observe the capability cards update automatically.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
