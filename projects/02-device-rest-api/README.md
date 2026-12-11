# 02 — Device REST API

## 1. Project Overview

Expose live hardware telemetry over a Next.js 16 App Router REST endpoint (`GET /api/device`) backed by a long-running Node.js gateway process (`gateway.ts`).

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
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

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/02-device-rest-api` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\02-device-rest-api   # (macOS/Linux: cd projects/02-device-rest-api)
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
cd projects\02-device-rest-api
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/02-device-rest-api` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Maintains the persistent mesh connection and exposes the snapshot endpoint/cache.
- `app/api/device/route.ts`: Next.js App Router GET handler returning the device snapshot.
- `components/device-cards.tsx` & `hooks/use-telemetry.ts`: Polls `/api/device` and renders capability-aware cards.

## 6. Expected Behavior & Output

- Opening `http://127.0.0.1:3000` displays live `BoardInfo`, `BatteryStatus`, and sensor cards updating on each poll; `curl http://127.0.0.1:3000/api/device` returns valid JSON.

## 7. Hands-On Experiments

- Open browser DevTools → Network tab and observe periodic `GET /api/device` requests and their payload.
- Temporarily change the poll interval in `use-telemetry.ts` and compare UI responsiveness vs. network request volume.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/02-device-rest-api` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
