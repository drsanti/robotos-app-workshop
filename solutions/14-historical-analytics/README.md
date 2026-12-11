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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/14-historical-analytics`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/14-historical-analytics`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/14-historical-analytics` (student starter is in `projects/14-historical-analytics`).

### Windows (PowerShell)
```powershell
cd solutions/14-historical-analytics
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/14-historical-analytics
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `lib/analytics.ts`: Runs SQL aggregation and bucketed queries against `telemetry.db`.
- `app/api/analytics/route.ts`: Returns computed summary stats and chart series.
- `components/analytics-panel.tsx`: Displays min/max/avg cards and historical trend bars.

## 7. Expected Behavior & Output

- `http://127.0.0.1:3000` shows live ingestion count alongside computed `min / max / avg` and time-bucketed history from SQLite.

## 8. Hands-On Experiments

- Collect data while stationary, then shake the board for 5 seconds and refresh analytics to see `MAX` spike while `AVG` stays near baseline.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
