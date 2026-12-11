# 01 — Device Connection

## 1. Project Overview

Connect a Node.js/TypeScript CLI application to a live ESP32-S3 board through `@robotos-workshop/device-gateway` and observe real `BoardInfo`, `BatteryStatus`, `Imu`, and `AudioLevel` telemetry frames.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Understand how `serial-bridge` exposes hardware protobuf frames over the local ROBOTOS mesh (`:7447`).
- Subscribe to typed telemetry callbacks in TypeScript without inventing or mocking missing fields.
- Inspect board capability bitmasks (`caps`) to handle differences between `ws28p` (IMU) and `es3c28p` (Mic/Audio).

## 2. Core Concepts & Theory

### Why Typed Pub/Sub & Capability-Aware Clients?
In a physical IoT system, hardware peripherals vary across board revisions and arrive asynchronously:
- **Decoupled Transport (Pub/Sub):** Your application does not open the USB serial port directly. Instead, `serial-bridge` owns the UART port, decodes COBS + Protobuf frames, and publishes them onto the local ROBOTOS mesh (`127.0.0.1:7447`). Multiple consumers (your app + `robotos ui`) can subscribe simultaneously without serial port conflicts.
- **Capability Negotiation:** Before subscribing to or rendering sensor streams, inspect `BoardInfo.caps`. A `ws28p` board advertises IMU capability, while `es3c28p` advertises microphone/audio capability. Robust applications adapt to `caps` rather than assuming every sensor exists.
- **Explicit Absence:** If a frame has not arrived yet or a sensor is absent, keep the value `null`/`undefined`—never fabricate placeholder numbers.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   USB Serial   ┌─────────────────┐   Mesh (:7447)   ┌──────────────────┐
│ ESP32-S3 Board   │ ─────────────► │  serial-bridge  │ ───────────────► │  main.ts (CLI)   │
│ (WS28P / ES3C28P)│   BoardInfo /  │                 │  Typed Pub/Sub   │  device-gateway  │
└──────────────────┘   Battery / IMU└─────────────────┘                  └────────┬─────────┘
                                                                                  │
                                                                                  ▼
                                                                         ┌──────────────────┐
                                                                         │ Terminal Output  │
                                                                         └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3        serial-bridge        device-gateway         main.ts (CLI)
   |                  |                    |                      |
   |-- BoardInfo ---->|                    |                      |
   |-- BatteryStatus->|                    |                      |
   |                  |-- Mesh Pub ------->|                      |
   |                  |                    |-- onTelemetry() ---->|
   |                  |                    |                      |-- console.log()
   |-- Imu / Audio -->|------------------->|--------------------->|-- format fields
```

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **reference solution** in `solutions/01-device-connection` (the student starter is in `projects/01-device-connection`).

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
cd solutions\01-device-connection
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/01-device-connection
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
cd solutions\01-device-connection
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/01-device-connection
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
```

- **Why each command:**
  - `setup-env` sets `ROBOTOS_CONNECT="tcp/127.0.0.1:7447"` (client mode) and clears `ROBOTOS_LISTEN` so your app connects to `serial-bridge`.
  - `pnpm --dir ../.. run doctor` runs a preflight check on Node.js, SDK entry, Protobuf schemas, native FFI DLL, and client env vars before starting code.
  - `pnpm dev` launches this lab (the TypeScript CLI app via `tsx`).
- **What you should see:** All 6 `PASS` lines from `doctor`, followed by live startup output in Terminal 2.

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd solutions\01-device-connection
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

## 5. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `01-device-connection`. Compare it with `projects/01-device-connection` if you get stuck.

- **Key solution target:** `main.ts` (`TODO(student)` around line 13: add a capability-appropriate subscriber and format real telemetry fields) (completed)

- `main.ts`: Creates a gateway client, subscribes to telemetry updates, prints `BoardInfo` and `BatteryStatus`, and cleanly shuts down on `SIGINT` (`Ctrl+C`).
- `@robotos-workshop/device-gateway`: Wraps the ROBOTOS TypeScript SDK + native FFI so your app receives typed JS objects.

## 6. Expected Behavior & Output

- Terminal prints `BoardInfo` (board SKU `ws28p` or `es3c28p`, firmware `0.4.1-rc1`, `caps`), followed by live `BatteryStatus` and sensor updates (`Imu` on `ws28p` or `AudioLevel` on `es3c28p`).

## 7. Hands-On Experiments

- Run `robotos ui --port 4789` in parallel and verify that the Inspector and `main.ts` show identical `BoardInfo` values.
- Unplug the USB cable briefly or stop `serial-bridge` and observe how the gateway reports waiting/stale status instead of crashing.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `solutions/01-device-connection` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
