# 05 — Realtime Sensor Charts

## 1. Project Overview

Visualize high-frequency IMU (`ax, ay, az`) and `AudioLevel` streams as live rolling time-series SVG charts in React 19.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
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

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/05-realtime-sensor-charts` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\05-realtime-sensor-charts   # (macOS/Linux: cd projects/05-realtime-sensor-charts)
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
cd projects\05-realtime-sensor-charts
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/05-realtime-sensor-charts` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `hooks/use-telemetry.ts`: Maintains rolling history arrays for IMU axes and audio level.
- `components/sensor-charts.tsx`: Maps rolling sample arrays into SVG coordinate space with axis labels and legends.

## 6. Expected Behavior & Output

- `http://127.0.0.1:3000` renders live scrolling waveform/line charts that react immediately when tilting `ws28p` or clapping near `es3c28p`.

## 7. Hands-On Experiments

- Place `ws28p` flat on the table and verify `az` hovers near `±9.81 m/s²`, then rotate 90° to watch `ax` or `ay` swap with `az`.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/05-realtime-sensor-charts` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
