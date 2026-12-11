# 05 — Realtime Sensor Charts

## 1. Project Overview

Visualize high-frequency IMU (`ax, ay, az`) and `AudioLevel` streams as live rolling time-series SVG charts in React 19.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Buffer streaming sensor samples in a fixed-capacity ring buffer (sliding window) to keep memory constant.
- Render crisp, zero-dependency SVG polylines that update at sensor cadence without layout thrashing.
- Auto-scale or clamp Y-axis ranges appropriately for acceleration (`m/s²`) and audio RMS/dB.

## 2. Core Concepts & Theory

### Ring Buffers & High-Frequency Chart Rendering
Appending every 50 Hz sensor packet to an unbounded array causes memory growth and sluggish React renders within minutes:
- **Bounded Sliding Window:** Keep only the latest *N* samples (e.g., 100–200 points). Oldest samples drop off as new ones arrive, giving constant *O(N)* render cost and predictable memory.
- **Lightweight SVG Polylines:** Converting *N* normalized points into a single SVG `<polyline points="..." />` avoids heavy canvas/DOM node churn while remaining razor-sharp on HiDPI screens.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   WS (:3001)     ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   gateway.ts    │ ───────────────► │ use-telemetry.ts │
│ (IMU / Audio)    │                  │                 │                  │  (Ring Buffer)   │
└──────────────────┘                  └─────────────────┘                  └────────┬─────────┘
                                                                                  │
                                                                                  ▼
                                                                         ┌──────────────────┐
                                                                         │ sensor-charts.tsx│
                                                                         │ (SVG Time-Series)│
                                                                         └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts         use-telemetry.ts      sensor-charts.tsx
   |                  |                     |                      |
   |-- Imu (20-50Hz)->|-- WS push --------->|-- push ring buf ---->|
   |-- AudioLevel --->|-- WS push --------->|-- push ring buf ---->|
   |                  |                     |                      |-- draw SVG
```

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/05-realtime-sensor-charts`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/05-realtime-sensor-charts`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/05-realtime-sensor-charts` (student starter is in `projects/05-realtime-sensor-charts`).

### Windows (PowerShell)
```powershell
cd solutions/05-realtime-sensor-charts
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/05-realtime-sensor-charts
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `hooks/use-telemetry.ts`: Maintains rolling history arrays for IMU axes and audio level.
- `components/sensor-charts.tsx`: Maps rolling sample arrays into SVG coordinate space with axis labels and legends.

## 7. Expected Behavior & Output

- `http://127.0.0.1:3000` renders live scrolling waveform/line charts that react immediately when tilting `ws28p` or clapping near `es3c28p`.

## 8. Hands-On Experiments

- Place `ws28p` flat on the table and verify `az` hovers near `±9.81 m/s²`, then rotate 90° to watch `ax` or `ay` swap with `az`.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
