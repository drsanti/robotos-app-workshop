# 01 — Device Connection

## 1. Project Overview

Connect a Node.js/TypeScript CLI application to a live ESP32-S3 board through `@robotos-workshop/device-gateway` and observe real `BoardInfo`, `BatteryStatus`, `Imu`, and `AudioLevel` telemetry frames.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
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

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/01-device-connection` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\01-device-connection   # (macOS/Linux: cd projects/01-device-connection)
pnpm dev
```

- **What `pnpm dev` does automatically (`tools/run-lab.mjs`):**
  1. Loads `.host-bundle` environment variables (`ROBOTOS_SDK_ENTRY`, `ROBOTOS_INTERFACES`, `ROBOTOS_FFI_LIB`, and `PATH`).
  2. Auto-detects your connected ESP32-S3 board and starts `serial-bridge --port auto --cmd-topic all` on `tcp/127.0.0.1:7447` (or reuses an already-running bridge). *(Set `$env:ROBOTOS_PORT="COM17"` if you have multiple boards plugged in.)*
  3. Starts this lab: launches `tsx main.ts` directly in this terminal.
- **What you should see:** `[bridge] serial-bridge: COMx @ 921600 baud` followed by live telemetry output in this terminal.
- **To stop:** Press `Ctrl+C` once — `run-lab.mjs` cleanly stops both the app and `serial-bridge`.

### (Optional) Inspect Live Mesh Traffic in a Second Terminal

```powershell
cd projects\01-device-connection
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/01-device-connection` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `main.ts`: Creates a gateway client, subscribes to telemetry updates, prints `BoardInfo` and `BatteryStatus`, and cleanly shuts down on `SIGINT` (`Ctrl+C`).
- `@robotos-workshop/device-gateway`: Wraps the ROBOTOS TypeScript SDK + native FFI so your app receives typed JS objects.

## 6. Expected Behavior & Output

- Terminal prints `BoardInfo` (board SKU `ws28p` or `es3c28p`, firmware `0.4.1-rc1`, `caps`), followed by live `BatteryStatus` and sensor updates (`Imu` on `ws28p` or `AudioLevel` on `es3c28p`).

## 7. Hands-On Experiments

- Run `robotos ui --port 4789` in parallel and verify that the Inspector and `main.ts` show identical `BoardInfo` values.
- Unplug the USB cable briefly or stop `serial-bridge` and observe how the gateway reports waiting/stale status instead of crashing.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/01-device-connection` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
