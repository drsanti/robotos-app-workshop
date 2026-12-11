# 02 — Device REST API

## 1. Project Overview

Expose live hardware telemetry over a Next.js 16 App Router REST endpoint (`GET /api/device`) backed by a long-running Node.js gateway process (`gateway.ts`).

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Understand why Next.js route handlers should read from a persistent gateway snapshot instead of opening FFI/mesh connections per HTTP request.
- Implement a typed JSON API route (`app/api/device/route.ts`) with `Cache-Control: no-store`.
- Poll the REST endpoint from a React 19 client component (`components/device-cards.tsx`).

## 2. Core Concepts & Theory

### State Snapshot Caching vs. Per-Request Connections
Opening a native FFI mesh client inside every HTTP request would take hundreds of milliseconds, leak sockets, and miss bursty telemetry frames:
- **Long-Running Gateway (`gateway.ts`):** Runs alongside Next.js, stays connected to the ROBOTOS mesh, and continuously updates an in-memory **Device Snapshot** (latest `BoardInfo`, `BatteryStatus`, `Imu`, `AudioLevel`, and `lastSeenAt`).
- **Stateless REST Handler (`GET /api/device`):** Reads the latest snapshot in microseconds and returns JSON with `no-store` headers so browsers never serve stale hardware state.
- **Polling Trade-off:** HTTP polling is simple and cache-debuggable, but introduces latency equal to the poll interval (addressed by WebSockets in Lab 03–04).

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   getSnapshot()  ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   gateway.ts    │ ───────────────► │ GET /api/device  │
│ + serial-bridge  │   Telemetry      │ (State Cache)   │                  │ (Next.js Route)  │
└──────────────────┘                  └─────────────────┘                  └────────┬─────────┘
                                                                                  │ JSON
                                                                                  ▼
                                                                         ┌──────────────────┐
                                                                         │  device-cards    │
                                                                         │  (React Poll UI) │
                                                                         └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts         GET /api/device        React UI (:3000)
   |                  |                     |                      |
   |-- Telemetry ---->| (update snapshot)   |                      |
   |                  |                     |<- fetch("/api/...") -|
   |                  |<- read snapshot ----|                      |
   |                  |-------------------->|                      |
   |                  |                     |-- 200 OK JSON ------>| (render cards)
```

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **reference solution** in `solutions/02-device-rest-api` (the student starter is in `projects/02-device-rest-api`).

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
cd solutions\02-device-rest-api
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/02-device-rest-api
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
cd solutions\02-device-rest-api
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/02-device-rest-api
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
cd solutions\02-device-rest-api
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

This folder contains the **complete working reference solution** for `02-device-rest-api`. Compare it with `projects/02-device-rest-api` if you get stuck.

- **Key solution target:** `app/api/device/route.ts` (`TODO(student)` around lines 5–10: return the live gateway snapshot JSON with `no-store` headers) (completed)

- `gateway.ts`: Maintains the persistent mesh connection and exposes the snapshot endpoint/cache.
- `app/api/device/route.ts`: Next.js App Router GET handler returning the device snapshot.
- `components/device-cards.tsx` & `hooks/use-telemetry.ts`: Polls `/api/device` and renders capability-aware cards.

## 6. Expected Behavior & Output

- Opening `http://127.0.0.1:3000` displays live `BoardInfo`, `BatteryStatus`, and sensor cards updating on each poll; `curl http://127.0.0.1:3000/api/device` returns valid JSON.

## 7. Hands-On Experiments

- Open browser DevTools → Network tab and observe periodic `GET /api/device` requests and their payload.
- Temporarily change the poll interval in `use-telemetry.ts` and compare UI responsiveness vs. network request volume.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `solutions/02-device-rest-api` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
