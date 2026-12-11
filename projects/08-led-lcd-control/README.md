# 08 — LED & LCD Control

## 1. Project Overview

Control the onboard RGB LED and 320×240 LCD text remotely from Next.js (`POST /api/led`, `POST /api/lcd`) while tracking confirmed shadow state.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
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

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/08-led-lcd-control` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\08-led-lcd-control   # (macOS/Linux: cd projects/08-led-lcd-control)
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
cd projects\08-led-lcd-control
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/08-led-lcd-control` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `app/api/led/route.ts`, `app/api/lcd/route.ts`, `app/api/cmd/route.ts`: Bounded API handlers.
- `components/led-lcd-panel.tsx`: Color picker/presets, LCD message input, and confirmed shadow status.

## 6. Expected Behavior & Output

- Changing the RGB color or LCD text in `http://127.0.0.1:3000` updates the physical LED/LCD on the board and reflects the confirmed shadow state.

## 7. Hands-On Experiments

- Send an LED command, then unplug the board and send another—observe the UI reporting timeout instead of falsely updating the shadow state.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/08-led-lcd-control` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
