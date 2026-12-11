# 16 — System Inspector & Coexistence

## 1. Project Overview

Run diagnostic mesh probes (`probe.ts`) alongside `robotos doctor`, `robotos node list`, `robotos topic list`, and `robotos ui --port 4789` on the same mesh.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Verify that multiple ROBOTOS mesh consumers coexist cleanly without serial port contention.
- Use CLI diagnostics (`robotos doctor`, `topic list`) and the web Inspector (`:4789`) to debug missing messages.
- Inspect decoded topic traffic directly from the mesh.

## 2. Core Concepts & Theory

### Multi-Consumer Mesh Observability
In traditional serial-only workflows, opening a debugger means closing your application because only one process can own `COMx` or `/dev/ttyACM0`:
- **Brokered Mesh (`:7447`):** `serial-bridge` is the single owner of the USB serial port. Your application, `probe.ts`, and `robotos ui --port 4789` all attach as peer mesh nodes.
- **Zero-Disruption Debugging:** You can inspect live topics, verify protobuf schemas, and check node health without ever stopping your running app.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   USB Serial   ┌─────────────────┐   Mesh (:7447)   ┌──────────────────┐
│ ESP32-S3 Board   │ ◄────────────► │  serial-bridge  │ ◄──────────────► │ probe.ts (CLI)   │
└──────────────────┘                └────────┬────────┘                  └──────────────────┘
                                             │ :7447 (Coexistence)
                                             ▼
                                    ┌─────────────────┐
                                    │ robotos ui      │
                                    │ (Inspector:4789)│
                                    └─────────────────┘
```

### Sequence Diagram

```
probe.ts / CLI     ROBOTOS Mesh (:7447)     serial-bridge       robotos ui (:4789)
   |                       |                      |                     |
   |-- doctor / probe ---->|<- BoardInfo ---------|                     |
   |                       |                      |-- live topics ----->|
   | (coexists cleanly without port conflict)                           |
```

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **student project** in `projects/16-system-inspector` (the complete reference solution is in `solutions/16-system-inspector`).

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
cd projects\16-system-inspector
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/16-system-inspector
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
cd projects\16-system-inspector
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/16-system-inspector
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
cd projects\16-system-inspector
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

- `probe.ts`: Connects to the ROBOTOS mesh, prints discovered nodes/topics, and reports live message cadence.

## 6. Expected Behavior & Output

- Running `pnpm dev` prints active mesh status and live device frames while `robotos ui --port 4789` simultaneously displays the same topics in your browser.

## 7. Hands-On Experiments

- Run `robotos node list` and `robotos topic list` in a second terminal while `pnpm dev` is active.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/16-system-inspector` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
