# 11 — Speech AI Dashboard

## 1. Project Overview

Display live Keyword Spotting (KWS) and Voice Activity Detection (VAD) `ClassificationEvent` results alongside `AudioLevel` on `ES3C28P`.

- **Supported Boards:** `es3c28p` (Mic + KWS/VAD model)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Correlate continuous `AudioLevel` telemetry with discrete `0x2E` KWS/VAD `ClassificationEvent` detections.
- Build a responsive speech-detection feed with clear keyword badges and timestamps.
- Handle quiet/idle intervals explicitly without fabricating fake detections.

## 2. Core Concepts & Theory

### Continuous Audio Telemetry vs. Sparse Keyword Events
Voice interfaces combine two different data cadences:
- **Continuous Signal (`AudioLevel`):** Updates periodically to show ambient noise floor and speech energy (useful for a live VU meter).
- **Sparse Events (`ClassificationEvent`):** Fires only when the on-device KWS/VAD model detects a keyword or voice activity frame. Combining both gives users immediate visual feedback that the microphone is alive even before a keyword triggers.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   0x2E MLEV      ┌─────────────────┐   WS (:3001)     ┌──────────────────┐
│ ES3C28P Mic/KWS  │ ───────────────► │   gateway.ts    │ ───────────────► │  speech-ai.tsx   │
│ (VAD + Keyword)  │ Audio + ClassEv  │ (AI Event Feed) │  keyword + dB    │ (KWS Feed + Mic) │
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
ES3C28P Mic/KWS  serial-bridge        gateway.ts        speech-ai.tsx
   |                  |                   |                   |
   |-- AudioLevel --->|-- Telemetry ----->|-- WS audio ------>| (VU meter)
   |-- 0x2E KWS ----->|-- Classification->|-- WS aiEvent ---->| (keyword badge)
```

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **reference solution** in `solutions/11-speech-ai-dashboard` (the student starter is in `projects/11-speech-ai-dashboard`).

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
cd solutions\11-speech-ai-dashboard
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/11-speech-ai-dashboard
source ../../tools/setup-env.example.sh
export ROBOTOS_LISTEN="tcp/127.0.0.1:7447"
unset ROBOTOS_CONNECT
serial-bridge --port /dev/cu.usbmodem* --cmd-topic all
```

### Step 3 — Terminal 2: Verify Environment & Run This Lab

**Windows (PowerShell):**
```powershell
cd solutions\11-speech-ai-dashboard
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/11-speech-ai-dashboard
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd solutions\11-speech-ai-dashboard
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# If port 4789 is already in use, open http://127.0.0.1:4789 or run: robotos ui --port 4790
```

- Press `Ctrl+C` in **Terminal 2** to stop this lab before switching to another project (`serial-bridge` in Terminal 1 can stay running).

## 5. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `11-speech-ai-dashboard`. Compare it with `projects/11-speech-ai-dashboard` if you get stuck.

- **Key solution target:** `components/speech-ai.tsx` (`TODO(student)` around line 12: render live KWS/VAD `ClassificationEvent` badges and confidence) (completed)

- `gateway.ts`: Forwards `AudioLevel` and `0x2E` KWS `ClassificationEvent` frames over WebSocket.
- `components/speech-ai.tsx`: Renders the live audio level bar and keyword detection log.

## 6. Expected Behavior & Output

- Speaking near `ES3C28P` moves the audio meter and logs live KWS/VAD `ClassificationEvent` detections with confidence scores.

## 7. Hands-On Experiments

- Adjust `mic.gain` via Lab 09 or `robotos` CLI and observe how ambient noise vs. keyword confidence responds.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `solutions/11-speech-ai-dashboard` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
