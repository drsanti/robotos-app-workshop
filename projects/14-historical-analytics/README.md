# 14 — Historical Analytics

## 1. Project Overview

Query stored SQLite telemetry (`telemetry.db`) to compute min/max/average statistics and time-bucketed trends via `GET /api/analytics`.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Write SQL aggregation queries (`MIN`, `MAX`, `AVG`, `COUNT`, time buckets) over persisted sensor data.
- Combine live gateway ingestion with historical SQLite queries in one full-stack app.
- Visualize aggregated historical trends in React (`components/analytics-panel.tsx`).

## 2. Core Concepts & Theory

### Downsampling & SQL Time-Bucket Aggregations
Rendering 100,000 raw SQLite rows directly in a browser freezes the DOM:
- **Compute Near the Data:** Use SQLite `GROUP BY` time buckets to compute `MIN`, `MAX`, and `AVG` on the server, returning only a compact summary array (e.g., 60 buckets) to Next.js.
- **Hot vs. Cold Path:** WebSocket handles the *hot path* (last-second live UI), while SQLite handles the *cold path* (minutes/hours of historical analysis).

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Telemetry      ┌─────────────────┐   SQL Aggregate  ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   SQLite WAL    │ ───────────────► │ analytics.ts     │
│ + gateway.ts     │                  │ (telemetry.db)  │  min/max/avg     │ /api/analytics   │
└──────────────────┘                  └─────────────────┘                  └────────┬─────────┘
                                                                                  │
                                                                                  ▼
                                                                         ┌──────────────────┐
                                                                         │analytics-panel   │
                                                                         │ (Trend Charts)   │
                                                                         └──────────────────┘
```

### Sequence Diagram

```
gateway.ts        telemetry.db         analytics.ts       analytics-panel.tsx
   |                   |                    |                     |
   |-- INSERT row ---->|                    |                     |
   |                   |                    |<- GET /api/analytics|
   |                   |<- SELECT bucket ---|                     |
   |                   |-- min/max/avg ---->|                     |
   |                   |                    |-- JSON summary ---->|
```

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **student project** in `projects/14-historical-analytics` (the complete reference solution is in `solutions/14-historical-analytics`).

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
cd projects\14-historical-analytics
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/14-historical-analytics
source ../../tools/setup-env.example.sh
export ROBOTOS_LISTEN="tcp/127.0.0.1:7447"
unset ROBOTOS_CONNECT
serial-bridge --port /dev/cu.usbmodem* --cmd-topic all
```

### Step 3 — Terminal 2: Verify Environment & Run This Lab

**Windows (PowerShell):**
```powershell
cd projects\14-historical-analytics
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/14-historical-analytics
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd projects\14-historical-analytics
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# If port 4789 is already in use, open http://127.0.0.1:4789 or run: robotos ui --port 4790
```

- Press `Ctrl+C` in **Terminal 2** to stop this lab before switching to another project (`serial-bridge` in Terminal 1 can stay running).

## 5. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `lib/analytics.ts`: Runs SQL aggregation and bucketed queries against `telemetry.db`.
- `app/api/analytics/route.ts`: Returns computed summary stats and chart series.
- `components/analytics-panel.tsx`: Displays min/max/avg cards and historical trend bars.

## 6. Expected Behavior & Output

- `http://127.0.0.1:3000` shows live ingestion count alongside computed `min / max / avg` and time-bucketed history from SQLite.

## 7. Hands-On Experiments

- Collect data while stationary, then shake the board for 5 seconds and refresh analytics to see `MAX` spike while `AVG` stays near baseline.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/14-historical-analytics` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
