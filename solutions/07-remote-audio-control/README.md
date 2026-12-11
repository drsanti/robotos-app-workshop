# 07 — Remote Audio Control

## 1. Project Overview

Send bounded `WaveCmd` (`0x83`) tone commands from Next.js (`POST /api/audio`) to the ESP32-S3 speaker and await real hardware `CmdAck` or timeout.

- **Supported Boards:** `es3c28p` (speaker); `ws28p` reports speaker unavailable
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Enforce strict server-side parameter bounds (frequency, duration, amplitude) before sending commands to physical hardware.
- Correlate asynchronous `CmdAck` responses with outgoing `WaveCmd` requests and handle timeouts explicitly.
- Provide an immediate Stop command and clean UI feedback for both `ACK` and `NACK/Timeout`.

## 2. Core Concepts & Theory

### Safe Bounded Actuation & Command/Ack Contracts
Sending unvalidated user input directly to physical actuators (speakers, motors, LEDs) can damage hardware or cause runaway behavior:
- **Server-Side Guardrails:** Validate `freqHz`, `durationMs`, and `amplitude` in `POST /api/audio` and reject free-run or out-of-range values with `HTTP 400`.
- **Ack Correlation:** Hardware commands over a mesh are asynchronous. `gateway.ts` assigns a command ID, dispatches `WaveCmd (0x83)`, and waits up to a bounded timeout for `CmdAck` from the MCU before resolving the HTTP response.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   POST /api/audio┌──────────────────┐
│ ES3C28P Speaker  │ ◄──────────────► │   gateway.ts    │ ◄─────────────── │ Next.js Audio UI │
│ (WaveCmd 0x83)   │   WaveCmd/CmdAck │ (Bounded Check) │   freq/dur/amp   │ (Tone + Stop)    │
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
Next.js UI      POST /api/audio      gateway.ts          ES3C28P
   |                  |                  |                  |
   |-- Play Tone ---->|                  |                  |
   |                  |-- validate ----->|                  |
   |                  |                  |-- WaveCmd(0x83)->| (beep)
   |                  |                  |<- CmdAck --------|
   |<- 200 OK + Ack --|<- resolve -------|                  |
```

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **reference solution** in `solutions/07-remote-audio-control` (the student starter is in `projects/07-remote-audio-control`).

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - **Every new terminal** must load `setup-env` first so `ROBOTOS_*`, `serial-bridge`, and `robotos` are available.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
cd <repo-root>
pnpm install
```

### Step 2 — Terminal 1: Start `serial-bridge` (Keep Running)

Replace `COM17` (Windows) or `/dev/cu.usbmodem*` (macOS/Linux) with your board's actual serial port.

**Windows (PowerShell):**
```powershell
cd solutions\07-remote-audio-control
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/07-remote-audio-control
source ../../tools/setup-env.example.sh
export ROBOTOS_LISTEN="tcp/127.0.0.1:7447"
unset ROBOTOS_CONNECT
serial-bridge --port /dev/cu.usbmodem* --cmd-topic all
```

### Step 3 — Terminal 2: Verify Environment & Run This Lab

**Windows (PowerShell):**
```powershell
cd solutions\07-remote-audio-control
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/07-remote-audio-control
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd solutions\07-remote-audio-control
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# If port 4789 is already in use, open http://127.0.0.1:4789 or run: robotos ui --port 4790
```

- Press `Ctrl+C` in **Terminal 2** to stop this lab before switching to another project (`serial-bridge` in Terminal 1 can stay running).

## 5. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `07-remote-audio-control`. Compare it with `projects/07-remote-audio-control` if you get stuck.

- **Key solution target:** `app/api/audio/route.ts` (`TODO(student)` around lines 7–11: validate bounded audio payload and dispatch `WaveCmd` via gateway) (completed)

- `app/api/audio/route.ts`: Validates tone parameters (`freq`, `duration`, `amp`) or `stop` action and calls `gateway.ts`.
- `gateway.ts`: Sends `WaveCmd (0x83)` and awaits `CmdAck`.
- `app/page.tsx` & `components/device-cards.tsx`: Provides frequency/duration controls, Play/Stop buttons, and ACK status.

## 6. Expected Behavior & Output

- Clicking **Play Tone** on `es3c28p` produces an audible beep at the requested frequency and displays `CmdAck` confirmation in the UI; out-of-range values are rejected.

## 7. Hands-On Experiments

- Send an out-of-range frequency (e.g., `50000 Hz`) via `curl` and confirm the API rejects it safely before touching hardware.
- Run `pnpm test` to see automated unit tests verifying bounded tone rejection in `audio.test.mjs`.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `solutions/07-remote-audio-control` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
