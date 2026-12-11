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

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **reference solution** in `solutions/04-device-dashboard` (the student starter is in `projects/04-device-dashboard`).

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - **Every new terminal** must load `setup-env` first so `ROBOTOS_*`, `serial-bridge`, and `robotos` are available.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
cd <repo-root>
pnpm install
```

- **Why:** Links workspace packages (`@robotos-workshop/device-gateway`, `projects/*`, `solutions/*`) and installs Next.js, React, TypeScript, and `tsx`.
- **What you should see:** `Done in ...s` with no unresolved peer/lockfile errors.

### Step 2 — Terminal 1: Start `serial-bridge` (Keep Running)

Replace `COM17` (Windows) or `/dev/cu.usbmodem*` (macOS/Linux) with your board's actual serial port.

**Windows (PowerShell):**
```powershell
cd solutions\04-device-dashboard
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/04-device-dashboard
source ../../tools/setup-env.example.sh
export ROBOTOS_LISTEN="tcp/127.0.0.1:7447"
unset ROBOTOS_CONNECT
serial-bridge --port /dev/cu.usbmodem* --cmd-topic all
```

- **Why each command:**
  - `setup-env` puts `serial-bridge` and `robotos` on your `PATH` and points the runtime to `.host-bundle`.
  - Setting `ROBOTOS_LISTEN="tcp/127.0.0.1:7447"` (and unsetting `ROBOTOS_CONNECT`) makes `serial-bridge` act as the **local mesh host** listening on port `7447`.
  - `--port COM17 --cmd-topic all` opens UART at `921600 baud`, decodes incoming COBS + Protobuf telemetry onto the mesh, and forwards all host-to-MCU commands (LED, LCD, Wave, Param) back to the board.
- **What you should see:**
  ```text
  serial-bridge: COM17 @ 921600 baud, robot_id=01
  [stats] frames=... bad=0 ...
  [mcu] heartbeat seq=...
  ```

### Step 3 — Terminal 2: Verify Environment & Run This Lab

**Windows (PowerShell):**
```powershell
cd solutions\04-device-dashboard
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/04-device-dashboard
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- **Why each command:**
  - `setup-env` sets `ROBOTOS_CONNECT="tcp/127.0.0.1:7447"` (client mode) and clears `ROBOTOS_LISTEN` so your app connects to `serial-bridge`.
  - `pnpm --dir ../.. run doctor` runs a preflight check on Node.js, SDK entry, Protobuf schemas, native FFI DLL, and client env vars before starting code.
  - `pnpm dev` launches this lab (the Node gateway + Next.js dev server on `http://127.0.0.1:3000`).
- **What you should see:** All 6 `PASS` lines from `doctor`, followed by `Ready` from Next.js — then open `http://127.0.0.1:3000` in your browser.

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd solutions\04-device-dashboard
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# If port 4789 is already in use, open http://127.0.0.1:4789/ or run: robotos ui --port 4790
```

- **Why:** Runs the ROBOTOS Web Inspector as an independent mesh consumer on `:7447` so you can inspect live nodes, topics, and decoded Protobuf payloads without stopping your app or contending for `COM17`.
- **What you should see:**
  ```text
  robotos ui listening on http://127.0.0.1:4789 (loopback only)
  Open http://127.0.0.1:4789/ in your browser to inspect live nodes and topics. Press Ctrl+C to stop.
  ```
  Your browser opens (or navigate to `http://127.0.0.1:4789/`) showing live `serial_bridge` nodes and `/robot/01/...` topics.

- Press `Ctrl+C` in **Terminal 2** to stop this lab before switching to another project (`serial-bridge` in Terminal 1 can stay running).

## 5. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `04-device-dashboard`. Compare it with `projects/04-device-dashboard` if you get stuck.

- **Key solution target:** `components/device-cards.tsx` (`TODO(student)` around line 16: render capability-aware telemetry cards for IMU / Audio / Battery) (completed)

- `gateway.ts`: Dual REST/WS telemetry gateway.
- `hooks/use-telemetry.ts`: Manages WebSocket lifecycle, reconnects, and React state.
- `components/device-cards.tsx`: Displays `BoardInfo`, `BatteryStatus`, and board-specific sensor cards.

## 6. Expected Behavior & Output

- `http://127.0.0.1:3000` shows a live Tailwind CSS 4 dashboard updating smoothly as you tilt `ws28p` or speak near `es3c28p`.

## 7. Hands-On Experiments

- Edit a label in `components/device-cards.tsx` while the app is running to verify Next.js HMR reconnects cleanly.
- Switch boards (`ws28p` ↔ `es3c28p`) and observe the capability cards update automatically.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `solutions/04-device-dashboard` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
