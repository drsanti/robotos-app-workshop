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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/11-speech-ai-dashboard`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/11-speech-ai-dashboard`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/11-speech-ai-dashboard` (student starter is in `projects/11-speech-ai-dashboard`).

### Windows (PowerShell)
```powershell
cd solutions/11-speech-ai-dashboard
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/11-speech-ai-dashboard
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `11-speech-ai-dashboard`. Compare it with `projects/11-speech-ai-dashboard` if you get stuck.

- **Key solution target:** `components/speech-ai.tsx` (`TODO(student)` around line 12: render live KWS/VAD `ClassificationEvent` badges and confidence) (completed)

- `gateway.ts`: Forwards `AudioLevel` and `0x2E` KWS `ClassificationEvent` frames over WebSocket.
- `components/speech-ai.tsx`: Renders the live audio level bar and keyword detection log.

## 7. Expected Behavior & Output

- Speaking near `ES3C28P` moves the audio meter and logs live KWS/VAD `ClassificationEvent` detections with confidence scores.

## 8. Hands-On Experiments

- Adjust `mic.gain` via Lab 09 or `robotos` CLI and observe how ambient noise vs. keyword confidence responds.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
