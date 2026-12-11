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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/01-device-connection`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/01-device-connection`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/01-device-connection` (student starter is in `projects/01-device-connection`).

### Windows (PowerShell)
```powershell
cd solutions/01-device-connection
pnpm dev
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/01-device-connection
pnpm dev
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `01-device-connection`. Compare it with `projects/01-device-connection` if you get stuck.

- **Key solution target:** `main.ts` (`TODO(student)` around line 13: add a capability-appropriate subscriber and format real telemetry fields) (completed)

- `main.ts`: Creates a gateway client, subscribes to telemetry updates, prints `BoardInfo` and `BatteryStatus`, and cleanly shuts down on `SIGINT` (`Ctrl+C`).
- `@robotos-workshop/device-gateway`: Wraps the ROBOTOS TypeScript SDK + native FFI so your app receives typed JS objects.

## 7. Expected Behavior & Output

- Terminal prints `BoardInfo` (board SKU `ws28p` or `es3c28p`, firmware `0.4.1-rc1`, `caps`), followed by live `BatteryStatus` and sensor updates (`Imu` on `ws28p` or `AudioLevel` on `es3c28p`).

## 8. Hands-On Experiments

- Run `robotos ui --port 4789` in parallel and verify that the Inspector and `main.ts` show identical `BoardInfo` values.
- Unplug the USB cable briefly or stop `serial-bridge` and observe how the gateway reports waiting/stale status instead of crashing.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
