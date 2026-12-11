# 17 — MCU Health Monitor

## 1. Project Overview

Monitor device liveness, telemetry freshness (`lastSeenAt` age), and battery health (`BatteryStatus`) with explicit stale/offline detection.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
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

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **student project** in `projects/17-mcu-health-monitor` (the complete reference solution is in `solutions/17-mcu-health-monitor`).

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
cd projects\17-mcu-health-monitor
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/17-mcu-health-monitor
source ../../tools/setup-env.example.sh
export ROBOTOS_LISTEN="tcp/127.0.0.1:7447"
unset ROBOTOS_CONNECT
serial-bridge --port /dev/cu.usbmodem* --cmd-topic all
```

### Step 3 — Terminal 2: Verify Environment & Run This Lab

**Windows (PowerShell):**
```powershell
cd projects\17-mcu-health-monitor
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/17-mcu-health-monitor
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd projects\17-mcu-health-monitor
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# If port 4789 is already in use, open http://127.0.0.1:4789 or run: robotos ui --port 4790
```

- Press `Ctrl+C` in **Terminal 2** to stop this lab before switching to another project (`serial-bridge` in Terminal 1 can stay running).

## 5. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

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
