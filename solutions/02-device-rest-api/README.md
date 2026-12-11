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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/02-device-rest-api`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/02-device-rest-api`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/02-device-rest-api` (student starter is in `projects/02-device-rest-api`).

### Windows (PowerShell)
```powershell
cd solutions/02-device-rest-api
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/02-device-rest-api
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `02-device-rest-api`. Compare it with `projects/02-device-rest-api` if you get stuck.

- **Key solution target:** `app/api/device/route.ts` (`TODO(student)` around lines 5–10: return the live gateway snapshot JSON with `no-store` headers) (completed)

- `gateway.ts`: Maintains the persistent mesh connection and exposes the snapshot endpoint/cache.
- `app/api/device/route.ts`: Next.js App Router GET handler returning the device snapshot.
- `components/device-cards.tsx` & `hooks/use-telemetry.ts`: Polls `/api/device` and renders capability-aware cards.

## 7. Expected Behavior & Output

- Opening `http://127.0.0.1:3000` displays live `BoardInfo`, `BatteryStatus`, and sensor cards updating on each poll; `curl http://127.0.0.1:3000/api/device` returns valid JSON.

## 8. Hands-On Experiments

- Open browser DevTools → Network tab and observe periodic `GET /api/device` requests and their payload.
- Temporarily change the poll interval in `use-telemetry.ts` and compare UI responsiveness vs. network request volume.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
