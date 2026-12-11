# 10 — Motion AI Dashboard

## 1. Project Overview

Stream live `0x2E` `MLEV` (`robotos.ai.v1.ClassificationEvent`) motion inference results from `ws28p` into a real-time React 19 AI dashboard.

- **Supported Boards:** `ws28p` (IMU + Motion AI model)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Decode `0x2E` `ClassificationEvent` frames carrying predicted class label, confidence score, and timestamp.
- Display live gesture/motion classifications alongside raw IMU context.
- Filter or highlight low-confidence vs. high-confidence predictions cleanly.

## 2. Core Concepts & Theory

### Edge Inference & ClassificationEvent Transport
Running TinyML / motion classification directly on the ESP32-S3 avoids streaming raw high-rate waveforms to the cloud:
- **Edge-to-Host Contract (`0x2E MLEV`):** The MCU runs inference locally and emits compact `ClassificationEvent` protobuf messages (`label`, `confidence`, `model_id`).
- **Confidence Interpretation:** A classifier always outputs a top class, even on ambiguous motion. UIs should display confidence percentages and distinguish uncertain predictions from clear gestures.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   0x2E MLEV      ┌─────────────────┐   WS (:3001)     ┌──────────────────┐
│ WS28P Motion AI  │ ───────────────► │   gateway.ts    │ ───────────────► │  motion-ai.tsx   │
│ (IMU Classifier) │ ClassificationEv │ (AI Event Feed) │  label + score   │ (Live Class UI)  │
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
WS28P AI         serial-bridge        gateway.ts        motion-ai.tsx
   |                  |                   |                   |
   |-- 0x2E MLEV ---->|                   |                   |
   |                  |-- Classification->|                   |
   |                  |                   |-- WS aiEvent ---->| (show gesture +
   |                  |                   |                   |  confidence)
```

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/10-motion-ai-dashboard` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\10-motion-ai-dashboard   # (macOS/Linux: cd projects/10-motion-ai-dashboard)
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
cd projects\10-motion-ai-dashboard
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/10-motion-ai-dashboard` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Listens for decoded `ClassificationEvent` frames from `serial-bridge` and pushes `aiEvent` over WebSocket.
- `components/motion-ai.tsx`: Displays the active motion class, confidence meter, and recent event timeline.

## 6. Expected Behavior & Output

- Moving or gesturing with `ws28p` updates the predicted motion class and confidence score live at `http://127.0.0.1:3000`.

## 7. Hands-On Experiments

- Compare `robotos ui --port 4789` AI topic messages with the dashboard event feed to verify zero dropped classifications.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/10-motion-ai-dashboard` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
