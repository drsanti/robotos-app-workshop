# 03 — WebSocket Server

## 1. Project Overview

Stream live hardware telemetry over a standalone WebSocket server (`gateway.ts` on port `3001`) and consume it with a TypeScript WebSocket client (`client.ts`).

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/03-websocket-server`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/03-websocket-server`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/03-websocket-server` (student starter is in `projects/03-websocket-server`).

### Windows (PowerShell)
```powershell
# Terminal 1 — Start WebSocket gateway (:3001)
cd solutions/03-websocket-server
pnpm dev

# Terminal 2 — Start WebSocket client
cd solutions/03-websocket-server
pnpm client
```

### macOS / Linux (bash / zsh)
```bash
# Terminal 1 — Start WebSocket gateway (:3001)
cd solutions/03-websocket-server
pnpm dev

# Terminal 2 — Start WebSocket client
cd solutions/03-websocket-server
pnpm client
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Connects to the ROBOTOS mesh and hosts a `ws` WebSocket server on port `3001`.
- `client.ts`: Connects to `ws://127.0.0.1:3001`, logs the initial snapshot, and prints incoming live events.

## 7. Expected Behavior & Output

- Terminal 1 (`pnpm dev`) listens on `ws://127.0.0.1:3001`; Terminal 2 (`pnpm client`) prints the initial snapshot followed by continuous live telemetry JSON.

## 8. Hands-On Experiments

- Start two `pnpm client` terminals at once and verify both receive identical live telemetry simultaneously.
- Restart `gateway.ts` while `client.ts` is running to observe connection close behavior.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
