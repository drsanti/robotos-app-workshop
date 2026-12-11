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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/17-mcu-health-monitor`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/17-mcu-health-monitor`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/17-mcu-health-monitor` (student starter is in `projects/17-mcu-health-monitor`).

### Windows (PowerShell)
```powershell
cd solutions/17-mcu-health-monitor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/17-mcu-health-monitor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Tracks `lastSeenAt` and computes freshness state.
- `components/health.tsx`: Displays battery gauge, link age in milliseconds/seconds, and ONLINE/STALE status badge.

## 7. Expected Behavior & Output

- While connected, status is `ONLINE` with live battery metrics; unplugging the board transitions the badge to `STALE` / `OFFLINE` within seconds.

## 8. Hands-On Experiments

- Disconnect the USB cable and time how quickly the health monitor flags the link as `STALE`, then reconnect and watch it recover.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
