# 18 — System Observability & Alerting

## 1. Project Overview

Implement stateful, deduplicated alert tracking (`lib/alerts.ts`) that logs only genuine `ACTIVE` and `RECOVERED` transitions.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Avoid alert fatigue by deduplicating repeated threshold violations.
- Emit explicit recovery events when metrics return within safe bounds.
- Verify alert state-machine transitions with automated unit tests (`alerts.test.mjs`).

## 2. Core Concepts & Theory

### Edge-Triggered Alert Deduplication
If an MCU's battery drops below threshold or its link goes stale at 20 Hz, a naive `if (bad) logAlert()` check floods the log with 1,200 duplicate alerts per minute:
- **State Machine (`OK` ↔ `ACTIVE`):** Store the current active alert set keyed by alert ID. Only emit an `ALERT ACTIVE` entry on the transition `OK → ACTIVE`.
- **Recovery Tracking:** When the condition clears, transition `ACTIVE → OK` and emit a single `RECOVERED` entry, giving operators a clean incident timeline.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   Transitions    ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   gateway.ts    │ ───────────────► │    alerts.ts     │
│ (Telemetry/AI)   │                  │ (Threshold Eval)│  Deduplicated    │ (Alert Tracker)  │
└──────────────────┘                  └─────────────────┘                  └────────┬─────────┘
                                                                                  │
                                                                                  ▼
                                                                         ┌──────────────────┐
                                                                         │observability.tsx │
                                                                         │ (Timeline & Log) │
                                                                         └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts          alerts.ts          observability.tsx
   |                  |                   |                      |
   |-- Bad metric --->|-- evaluate ------>|-- ACTIVE (log once)->|
   |-- Bad metric --->|-- evaluate ------>|  (deduplicated)      |
   |-- Normal metric->|-- evaluate ------>|-- RECOVERED (log) -->|
```

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/18-system-observability` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\18-system-observability   # (macOS/Linux: cd projects/18-system-observability)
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
cd projects\18-system-observability
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/18-system-observability` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `lib/alerts.ts`: Stateful alert tracker with transition deduplication.
- `components/observability.tsx`: Live alert status badges and incident transition timeline.

## 6. Expected Behavior & Output

- Triggering a stale link or threshold breach logs **one** `ACTIVE` alert (no spam), and restoring normal operation logs **one** `RECOVERED` event.

## 7. Hands-On Experiments

- Run `pnpm test` at the workspace root to see `alerts.test.mjs` verify deduplication and recovery transitions deterministically.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/18-system-observability` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
