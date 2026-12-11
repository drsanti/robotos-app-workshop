# 08 — LED & LCD Control

## 1. Project Overview

Control the onboard RGB LED and 320×240 LCD text remotely from Next.js (`POST /api/led`, `POST /api/lcd`) while tracking confirmed shadow state.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Maintain a **Device Shadow** (desired vs. confirmed state) in `gateway.ts` updated only on real `CmdAck`.
- Clamp RGB channels (`0–255`) and sanitize LCD text payloads safely.
- Coordinate multi-endpoint Next.js App Router controls (`led-lcd-panel.tsx`).

## 2. Core Concepts & Theory

### Device Shadow State & Confirmed Synchronization
When a user clicks "Set LED Red" in a web browser, the UI must distinguish between *"request sent"* and *"hardware confirmed"*:
- **Shadow State:** `gateway.ts` records the last confirmed LED RGB and LCD message only after receiving `CmdAck` from the board.
- **Why Not Optimistic-Only?** If the board is unplugged or rejects a command, optimistic-only UI lies to the operator. Shadow state keeps the dashboard truthful to physical reality.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   POST /api/*    ┌──────────────────┐
│ ESP32-S3 Board   │ ◄──────────────► │   gateway.ts    │ ◄─────────────── │ led-lcd-panel.tsx│
│ (LED + 320x240)  │   LedCmd/LcdCmd  │ (Shadow State)  │  /api/led, /lcd  │ (Color & Text)   │
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
led-lcd-panel     POST /api/led|lcd    gateway.ts        ESP32-S3
   |                     |                 |                |
   |-- Set RGB / Text -->|                 |                |
   |                     |-- send cmd ---->|                |
   |                     |                 |-- Led/LcdCmd ->| (update HW)
   |                     |                 |<- CmdAck ------|
   |<- shadow state -----|<- updated ------|                |
```

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/08-led-lcd-control`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/08-led-lcd-control`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/08-led-lcd-control` (student starter is in `projects/08-led-lcd-control`).

### Windows (PowerShell)
```powershell
cd solutions/08-led-lcd-control
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/08-led-lcd-control
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `app/api/led/route.ts`, `app/api/lcd/route.ts`, `app/api/cmd/route.ts`: Bounded API handlers.
- `components/led-lcd-panel.tsx`: Color picker/presets, LCD message input, and confirmed shadow status.

## 7. Expected Behavior & Output

- Changing the RGB color or LCD text in `http://127.0.0.1:3000` updates the physical LED/LCD on the board and reflects the confirmed shadow state.

## 8. Hands-On Experiments

- Send an LED command, then unplug the board and send another—observe the UI reporting timeout instead of falsely updating the shadow state.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
