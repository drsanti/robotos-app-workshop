# 17 — MCU Health Monitor

## 1. Project Overview

Monitor device liveness, telemetry freshness (`lastSeenAt` age), and battery health (`BatteryStatus`) with explicit stale/offline detection.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Track message age (`Date.now() - lastSeenAt`) to detect silent link drops immediately.
- Distinguish `ONLINE`, `STALE`, and `DISCONNECTED` states clearly in the UI.
- Monitor battery voltage/percentage without fabricating readings when disconnected.

## 2. Core Concepts & Theory

### Heartbeat Freshness & Stale-Link Detection
A dashboard that keeps showing the last battery voltage forever after a board loses power is dangerous:
- **Freshness Budget:** Every incoming frame updates `lastSeenAt`. A periodic timer compares `now - lastSeenAt` against a freshness threshold (e.g., 3–5 seconds).
- **Explicit Degradation:** Once the age exceeds the threshold, transition the board status to `STALE` / `OFFLINE` so operators immediately know the telemetry is no longer live.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   WS / REST      ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   gateway.ts    │ ───────────────► │    health.tsx    │
│ (Battery/Status) │   Heartbeat/Age  │ (Freshness Calc)│                  │ (Stale/OK Gauge) │
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts             health.tsx
   |                  |                      |
   |-- BatteryStatus->|-- lastSeenAt = now ->| (ONLINE / Green)
   |   (disconnect)   |                      |
   |                  |-- age > threshold -->| (STALE / Amber-Red)
```

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/17-mcu-health-monitor` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\17-mcu-health-monitor   # (macOS/Linux: cd projects/17-mcu-health-monitor)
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
cd projects\17-mcu-health-monitor
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/17-mcu-health-monitor` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Tracks `lastSeenAt` and computes freshness state.
- `components/health.tsx`: Displays battery gauge, link age in milliseconds/seconds, and ONLINE/STALE status badge.

## 6. Expected Behavior & Output

- While connected, status is `ONLINE` with live battery metrics; unplugging the board transitions the badge to `STALE` / `OFFLINE` within seconds.

## 7. Hands-On Experiments

- Disconnect the USB cable and time how quickly the health monitor flags the link as `STALE`, then reconnect and watch it recover.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/17-mcu-health-monitor` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
