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

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **student project** in `projects/06-device-visualizer` (the complete reference solution is in `solutions/06-device-visualizer`).

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - **Every new terminal** must load `setup-env` first so `ROBOTOS_*`, `serial-bridge`, and `robotos` are available.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
cd <repo-root>
pnpm install
```

- **Why:** Links workspace packages (`@robotos-workshop/device-gateway`, `projects/*`, `solutions/*`) and installs Next.js, React, TypeScript, and `tsx`.
- **What you should see:** `Done in ...s` with no unresolved peer/lockfile errors.

### Step 2 — Terminal 1: Start `serial-bridge` (Keep Running)

Replace `COM17` (Windows) or `/dev/cu.usbmodem*` (macOS/Linux) with your board's actual serial port.

**Windows (PowerShell):**
```powershell
cd projects\06-device-visualizer
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/06-device-visualizer
source ../../tools/setup-env.example.sh
export ROBOTOS_LISTEN="tcp/127.0.0.1:7447"
unset ROBOTOS_CONNECT
serial-bridge --port /dev/cu.usbmodem* --cmd-topic all
```

- **Why each command:**
  - `setup-env` puts `serial-bridge` and `robotos` on your `PATH` and points the runtime to `.host-bundle`.
  - Setting `ROBOTOS_LISTEN="tcp/127.0.0.1:7447"` (and unsetting `ROBOTOS_CONNECT`) makes `serial-bridge` act as the **local mesh host** listening on port `7447`.
  - `--port COM17 --cmd-topic all` opens UART at `921600 baud`, decodes incoming COBS + Protobuf telemetry onto the mesh, and forwards all host-to-MCU commands (LED, LCD, Wave, Param) back to the board.
- **What you should see:**
  ```text
  serial-bridge: COM17 @ 921600 baud, robot_id=01
  [stats] frames=... bad=0 ...
  [mcu] heartbeat seq=...
  ```

### Step 3 — Terminal 2: Verify Environment & Run This Lab

**Windows (PowerShell):**
```powershell
cd projects\06-device-visualizer
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/06-device-visualizer
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- **Why each command:**
  - `setup-env` sets `ROBOTOS_CONNECT="tcp/127.0.0.1:7447"` (client mode) and clears `ROBOTOS_LISTEN` so your app connects to `serial-bridge`.
  - `pnpm --dir ../.. run doctor` runs a preflight check on Node.js, SDK entry, Protobuf schemas, native FFI DLL, and client env vars before starting code.
  - `pnpm dev` launches this lab (the Node gateway + Next.js dev server on `http://127.0.0.1:3000`).
- **What you should see:** All 6 `PASS` lines from `doctor`, followed by `Ready` from Next.js — then open `http://127.0.0.1:3000` in your browser.

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd projects\06-device-visualizer
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# If port 4789 is already in use, open http://127.0.0.1:4789/ or run: robotos ui --port 4790
```

- **Why:** Runs the ROBOTOS Web Inspector as an independent mesh consumer on `:7447` so you can inspect live nodes, topics, and decoded Protobuf payloads without stopping your app or contending for `COM17`.
- **What you should see:**
  ```text
  robotos ui listening on http://127.0.0.1:4789 (loopback only)
  Open http://127.0.0.1:4789/ in your browser to inspect live nodes and topics. Press Ctrl+C to stop.
  ```
  Your browser opens (or navigate to `http://127.0.0.1:4789/`) showing live `serial_bridge` nodes and `/robot/01/...` topics.

- Press `Ctrl+C` in **Terminal 2** to stop this lab before switching to another project (`serial-bridge` in Terminal 1 can stay running).

## 5. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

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
