# 03 — WebSocket Server

## 1. Project Overview

Stream live hardware telemetry over a standalone WebSocket server (`gateway.ts` on port `3001`) and consume it with a TypeScript WebSocket client (`client.ts`).

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Contrast event-driven WebSocket push against HTTP polling.
- Send an immediate initial snapshot on client connect so newly joined clients do not wait for the next sensor tick.
- Broadcast live telemetry deltas to multiple connected clients concurrently.

## 2. Core Concepts & Theory

### Push-Based Streaming & Initial State Hydration
When streaming 20–50 Hz sensor data, HTTP polling wastes bandwidth on empty headers and adds jitter:
- **Full-Duplex WebSocket (`:3001`):** After a single HTTP Upgrade handshake, frames flow with only a few bytes of framing overhead and sub-millisecond server-to-client dispatch.
- **Snapshot-on-Connect:** A client connecting between telemetry ticks should immediately receive the last known state (`snapshot`), followed by incremental `telemetry` updates.
- **Clean Teardown:** Remove disconnected sockets from the broadcast set on `close`/`error` to prevent memory leaks.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   WS (:3001)     ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   gateway.ts    │ ───────────────► │   client.ts      │
│ + serial-bridge  │   Live Frames    │  (WS Server)    │  Push JSON       │  (WS Client CLI) │
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts (:3001)         client.ts
   |                      |                      |
   |                      |<- WebSocket connect -|
   |                      |-- initial snapshot ->|
   |-- Telemetry -------->|                      |
   |                      |-- broadcast JSON --->|-- print event
```

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/03-websocket-server` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\03-websocket-server   # (macOS/Linux: cd projects/03-websocket-server)
pnpm dev
```

- **What `pnpm dev` does automatically (`tools/run-lab.mjs`):**
  1. Loads `.host-bundle` environment variables (`ROBOTOS_SDK_ENTRY`, `ROBOTOS_INTERFACES`, `ROBOTOS_FFI_LIB`, and `PATH`).
  2. Auto-detects your connected ESP32-S3 board and starts `serial-bridge --port auto --cmd-topic all` on `tcp/127.0.0.1:7447` (or reuses an already-running bridge). *(Set `$env:ROBOTOS_PORT="COM17"` if you have multiple boards plugged in.)*
  3. Starts this lab: starts `gateway.ts` on `:3001` and then launches `client.ts` automatically.
- **What you should see:** `[bridge] serial-bridge: COMx @ 921600 baud` followed by live telemetry output in this terminal.
- **To stop:** Press `Ctrl+C` once — `run-lab.mjs` cleanly stops both the app and `serial-bridge`.

### (Optional) Inspect Live Mesh Traffic in a Second Terminal

```powershell
cd projects\03-websocket-server
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/03-websocket-server` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Connects to the ROBOTOS mesh and hosts a `ws` WebSocket server on port `3001`.
- `client.ts`: Connects to `ws://127.0.0.1:3001`, logs the initial snapshot, and prints incoming live events.

## 6. Expected Behavior & Output

- Terminal 1 (`pnpm dev`) listens on `ws://127.0.0.1:3001`; Terminal 2 (`pnpm client`) prints the initial snapshot followed by continuous live telemetry JSON.

## 7. Hands-On Experiments

- Start two `pnpm client` terminals at once and verify both receive identical live telemetry simultaneously.
- Restart `gateway.ts` while `client.ts` is running to observe connection close behavior.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/03-websocket-server` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
