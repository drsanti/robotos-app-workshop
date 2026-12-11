# 18 — System Observability & Alerting

## 1. Project Overview

Implement stateful, deduplicated alert tracking (`lib/alerts.ts`) that logs only genuine `ACTIVE` and `RECOVERED` transitions.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/18-system-observability`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/18-system-observability`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/18-system-observability` (student starter is in `projects/18-system-observability`).

### Windows (PowerShell)
```powershell
cd solutions/18-system-observability
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/18-system-observability
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `lib/alerts.ts`: Stateful alert tracker with transition deduplication.
- `components/observability.tsx`: Live alert status badges and incident transition timeline.

## 7. Expected Behavior & Output

- Triggering a stale link or threshold breach logs **one** `ACTIVE` alert (no spam), and restoring normal operation logs **one** `RECOVERED` event.

## 8. Hands-On Experiments

- Run `pnpm test` at the workspace root to see `alerts.test.mjs` verify deduplication and recovery transitions deterministically.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
