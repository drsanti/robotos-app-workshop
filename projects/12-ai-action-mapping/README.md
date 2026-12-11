# 12 — AI Action Mapping

## 1. Project Overview

Create a configurable rule engine in `gateway.ts` that maps incoming `ClassificationEvent` labels above a confidence threshold to bounded hardware actions (`WaveCmd`, LED, LCD).

- **Supported Boards:** Both (`ws28p` Motion AI, `es3c28p` Speech AI)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Implement deterministic rule matching (`label` + `minConfidence` + `cooldownMs`) in TypeScript.
- Prevent actuator oscillation or feedback loops using per-rule cooldown timers.
- Add/toggle rules dynamically from Next.js (`POST /api/rules`).

## 2. Core Concepts & Theory

### Event-Driven Rule Engines & Cooldown Protection
Connecting AI inference directly to physical actuators requires safeguards against rapid re-triggering:
- **Confidence Gate:** Only fire when `event.confidence >= rule.minConfidence`.
- **Cooldown Debounce:** If a keyword or gesture stays active across multiple consecutive frames, a per-rule `cooldownMs` window prevents spamming the speaker or LED with duplicate commands.
- **Closed-Loop Observability:** Log every triggered action alongside the originating AI event so operators can audit why hardware reacted.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   0x2E ClassEv   ┌─────────────────┐   Rule Match     ┌──────────────────┐
│ ESP32-S3 AI      │ ───────────────► │   gateway.ts    │ ───────────────► │ action-mapper.tsx│
│ (KWS / Motion)   │                  │ (Rule Engine)   │                  │ (/api/rules)     │
└────────▲─────────┘                  └────────┬────────┘                  └──────────────────┘
         │           WaveCmd / LedCmd          │
         └─────────────────────────────────────┘
```

### Sequence Diagram

```
ESP32-S3 AI        gateway.ts (Rules)     action-mapper.tsx    ESP32-S3 Actuator
   |                      |                      |                    |
   |                      |<- POST /api/rules ---|                    |
   |-- Classification --->|                      |                    |
   |                      |-- match rule ------->| (log trigger)      |
   |                      |-- WaveCmd / LedCmd ---------------------->|
```

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **student project** in `projects/12-ai-action-mapping` (the complete reference solution is in `solutions/12-ai-action-mapping`).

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
cd projects\12-ai-action-mapping
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/12-ai-action-mapping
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
cd projects\12-ai-action-mapping
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd projects/12-ai-action-mapping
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
cd projects\12-ai-action-mapping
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

- `gateway.ts`: Evaluates active rules against incoming `ClassificationEvent` frames and dispatches bounded LED/LCD/Audio commands.
- `app/api/rules/route.ts`: Lets the UI inspect, add, or toggle automation rules.
- `components/action-mapper.tsx`: Rule builder and trigger execution log.

## 6. Expected Behavior & Output

- Configuring a rule (e.g., detected label → LED color or short tone) triggers the physical board automatically when that AI event occurs.

## 7. Hands-On Experiments

- Set a short vs. long cooldown (`500 ms` vs. `3000 ms`) and observe how it suppresses duplicate triggers during sustained motion or speech.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/12-ai-action-mapping` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
