# 10 — Motion AI Dashboard

## 1. Project Overview

Stream live `0x2E` `MLEV` (`robotos.ai.v1.ClassificationEvent`) motion inference results from `ws28p` into a real-time React 19 AI dashboard.

- **Supported Boards:** `ws28p` (IMU + Motion AI model)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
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

## 4. Step-by-Step Setup & How to Run (Follow Exactly)

> You are viewing the **reference solution** in `solutions/10-motion-ai-dashboard` (the student starter is in `projects/10-motion-ai-dashboard`).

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
cd solutions\10-motion-ai-dashboard
. ..\..\tools\setup-env.ps1
$env:ROBOTOS_LISTEN = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_CONNECT -ErrorAction SilentlyContinue
serial-bridge --port COM17 --cmd-topic all
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/10-motion-ai-dashboard
source ../../tools/setup-env.example.sh
export ROBOTOS_LISTEN="tcp/127.0.0.1:7447"
unset ROBOTOS_CONNECT
serial-bridge --port /dev/cu.usbmodem* --cmd-topic all
```

### Step 3 — Terminal 2: Verify Environment & Run This Lab

**Windows (PowerShell):**
```powershell
cd solutions\10-motion-ai-dashboard
. ..\..\tools\setup-env.ps1
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

**macOS / Linux (bash / zsh):**
```bash
cd solutions/10-motion-ai-dashboard
source ../../tools/setup-env.example.sh
pnpm --dir ../.. run doctor
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### Step 4 — (Optional) Terminal 3: Inspect Live Mesh Traffic

```powershell
# Windows (PowerShell)
cd solutions\10-motion-ai-dashboard
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# If port 4789 is already in use, open http://127.0.0.1:4789 or run: robotos ui --port 4790
```

- Press `Ctrl+C` in **Terminal 2** to stop this lab before switching to another project (`serial-bridge` in Terminal 1 can stay running).

## 5. Reference Solution & Source Walkthrough

This folder contains the **complete working reference solution** for `10-motion-ai-dashboard`. Compare it with `projects/10-motion-ai-dashboard` if you get stuck.

- **Key solution target:** `components/motion-ai.tsx` (`TODO(student)` around line 12: render live motion `ClassificationEvent` label, confidence bar, and history) (completed)

- `gateway.ts`: Listens for decoded `ClassificationEvent` frames from `serial-bridge` and pushes `aiEvent` over WebSocket.
- `components/motion-ai.tsx`: Displays the active motion class, confidence meter, and recent event timeline.

## 6. Expected Behavior & Output

- Moving or gesturing with `ws28p` updates the predicted motion class and confidence score live at `http://127.0.0.1:3000`.

## 7. Hands-On Experiments

- Compare `robotos ui --port 4789` AI topic messages with the dashboard event feed to verify zero dropped classifications.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `solutions/10-motion-ai-dashboard` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
