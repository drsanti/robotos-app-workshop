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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/07-remote-audio-control`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/07-remote-audio-control`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/07-remote-audio-control` (student starter is in `projects/07-remote-audio-control`).

### Windows (PowerShell)
```powershell
cd solutions/07-remote-audio-control
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/07-remote-audio-control
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `07-remote-audio-control`. Compare it with `projects/07-remote-audio-control` if you get stuck.

- **Key solution target:** `app/api/audio/route.ts` (`TODO(student)` around lines 7–11: validate bounded audio payload and dispatch `WaveCmd` via gateway) (completed)

- `app/api/audio/route.ts`: Validates tone parameters (`freq`, `duration`, `amp`) or `stop` action and calls `gateway.ts`.
- `gateway.ts`: Sends `WaveCmd (0x83)` and awaits `CmdAck`.
- `app/page.tsx` & `components/device-cards.tsx`: Provides frequency/duration controls, Play/Stop buttons, and ACK status.

## 7. Expected Behavior & Output

- Clicking **Play Tone** on `es3c28p` produces an audible beep at the requested frequency and displays `CmdAck` confirmation in the UI; out-of-range values are rejected.

## 8. Hands-On Experiments

- Send an out-of-range frequency (e.g., `50000 Hz`) via `curl` and confirm the API rejects it safely before touching hardware.
- Run `pnpm test` to see automated unit tests verifying bounded tone rejection in `audio.test.mjs`.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
