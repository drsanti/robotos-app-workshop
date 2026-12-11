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

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/12-ai-action-mapping`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/12-ai-action-mapping`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/12-ai-action-mapping` (student starter is in `projects/12-ai-action-mapping`).

### Windows (PowerShell)
```powershell
cd solutions/12-ai-action-mapping
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/12-ai-action-mapping
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Evaluates active rules against incoming `ClassificationEvent` frames and dispatches bounded LED/LCD/Audio commands.
- `app/api/rules/route.ts`: Lets the UI inspect, add, or toggle automation rules.
- `components/action-mapper.tsx`: Rule builder and trigger execution log.

## 7. Expected Behavior & Output

- Configuring a rule (e.g., detected label → LED color or short tone) triggers the physical board automatically when that AI event occurs.

## 8. Hands-On Experiments

- Set a short vs. long cooldown (`500 ms` vs. `3000 ms`) and observe how it suppresses duplicate triggers during sustained motion or speech.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
