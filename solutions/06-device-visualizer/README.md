# 06 — Device Visualizer

## 1. Project Overview

Transform raw 3-axis accelerometer (`ax, ay, az`) and gyroscope (`gx, gy, gz`) telemetry into a live 3D/2D board attitude visualizer.

- **Supported Boards:** `ws28p` (IMU required; `es3c28p` shows capability notice)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/06-device-visualizer`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/06-device-visualizer`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/06-device-visualizer` (student starter is in `projects/06-device-visualizer`).

### Windows (PowerShell)
```powershell
cd solutions/06-device-visualizer
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/06-device-visualizer
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `components/visualizer.tsx`: Computes pitch/roll from `imuAx`, `imuAy`, `imuAz` and applies CSS 3D perspective transforms to a virtual board card.
- `hooks/use-telemetry.ts`: Streams live IMU frames from `gateway.ts`.

## 7. Expected Behavior & Output

- Tilting `ws28p` forward, backward, left, or right rotates the on-screen board model in real time alongside numeric pitch/roll readouts.

## 8. Hands-On Experiments

- Tilt the board 45° and compare the displayed pitch/roll angle against a physical reference.
- Shake the board sharply and observe how linear acceleration briefly disturbs the gravity-only angle estimate.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
