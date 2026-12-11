# 06 — Device Visualizer

## 1. Project Overview

Transform raw 3-axis accelerometer (`ax, ay, az`) and gyroscope (`gx, gy, gz`) telemetry into a live 3D/2D board attitude visualizer.

- **Supported Boards:** `ws28p` (IMU required; `es3c28p` shows capability notice)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Compute pitch and roll angles from 3-axis gravity projection using `atan2`.
- Understand why gravity acts as an absolute tilt reference when the board is quasi-static.
- Drive CSS 3D transforms (`rotateX`, `rotateY`) smoothly from live WebSocket telemetry.

## 2. Core Concepts & Theory

### Attitude Estimation from Accelerometer Telemetry
When a board is stationary or moving slowly, the accelerometer measures Earth's gravity vector (magnitude $\approx 9.81\text{ m/s}^2$):
- **Pitch & Roll Geometry:**
  - $\text{roll} = \operatorname{atan2}(a_y, a_z)$
  - $\text{pitch} = \operatorname{atan2}(-a_x, \sqrt{a_y^2 + a_z^2})$
- **Why `atan2`?** Unlike `asin`, `atan2` handles all four quadrants cleanly and avoids division-by-zero singularities when the board is vertical.
- **Dynamic Acceleration Caveat:** Rapid linear shaking introduces non-gravitational acceleration, causing transient tilt spikes unless fused with gyroscope integration.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   WS (:3001)     ┌──────────────────┐
│ WS28P IMU        │ ───────────────► │   gateway.ts    │ ───────────────► │ visualizer.tsx   │
│ (ax, ay, az, gyr)│                  │                 │                  │ (Pitch/Roll Tilt)│
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
WS28P IMU         gateway.ts         use-telemetry.ts       visualizer.tsx
   |                  |                     |                      |
   |-- Imu sample --->|-- WS push --------->|-- imuAx/Ay/Az ------>|
   |                  |                     |                      |-- atan2 tilt
   |                  |                     |                      |-- animate board
```

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/06-device-visualizer` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\06-device-visualizer   # (macOS/Linux: cd projects/06-device-visualizer)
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
cd projects\06-device-visualizer
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/06-device-visualizer` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `components/visualizer.tsx`: Computes pitch/roll from `imuAx`, `imuAy`, `imuAz` and applies CSS 3D perspective transforms to a virtual board card.
- `hooks/use-telemetry.ts`: Streams live IMU frames from `gateway.ts`.

## 6. Expected Behavior & Output

- Tilting `ws28p` forward, backward, left, or right rotates the on-screen board model in real time alongside numeric pitch/roll readouts.

## 7. Hands-On Experiments

- Tilt the board 45° and compare the displayed pitch/roll angle against a physical reference.
- Shake the board sharply and observe how linear acceleration briefly disturbs the gravity-only angle estimate.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/06-device-visualizer` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
