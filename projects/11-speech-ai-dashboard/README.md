# 11 — Speech AI Dashboard

## 1. Project Overview

Display live Keyword Spotting (KWS) and Voice Activity Detection (VAD) `ClassificationEvent` results alongside `AudioLevel` on `ES3C28P`.

- **Supported Boards:** `es3c28p` (Mic + KWS/VAD model)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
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

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/11-speech-ai-dashboard` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\11-speech-ai-dashboard   # (macOS/Linux: cd projects/11-speech-ai-dashboard)
pnpm dev
```

- **What `pnpm dev` does automatically (`tools/run-lab.mjs`):**
  1. Loads `.host-bundle` environment variables (`ROBOTOS_SDK_ENTRY`, `ROBOTOS_INTERFACES`, `ROBOTOS_FFI_LIB`, and `PATH`).
  2. Auto-detects your connected ESP32-S3 board and starts `serial-bridge --port auto --cmd-topic all` on `tcp/127.0.0.1:7447` (or reuses an already-running bridge). *(Set `$env:ROBOTOS_PORT="COM17"` if you have multiple boards plugged in.)*
  3. Starts this lab: starts `gateway.ts` on `:3001` and the Next.js UI on `http://127.0.0.1:3000`.
- **What you should see:** `[bridge] serial-bridge: COMx @ 921600 baud`, `Gateway http://127.0.0.1:3001`, and `Ready` — then open **`http://127.0.0.1:3000`** in your browser.
- **To stop:** Press `Ctrl+C` once — `run-lab.mjs` cleanly stops both the app and `serial-bridge`.

### (Optional) Inspect Live Mesh Traffic in a Second Terminal

```powershell
cd projects\11-speech-ai-dashboard
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/11-speech-ai-dashboard` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Forwards `AudioLevel` and `0x2E` KWS `ClassificationEvent` frames over WebSocket.
- `components/speech-ai.tsx`: Renders the live audio level bar and keyword detection log.

## 6. Expected Behavior & Output

- Speaking near `ES3C28P` moves the audio meter and logs live KWS/VAD `ClassificationEvent` detections with confidence scores.

## 7. Hands-On Experiments

- Adjust `mic.gain` via Lab 09 or `robotos` CLI and observe how ambient noise vs. keyword confidence responds.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/11-speech-ai-dashboard` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
