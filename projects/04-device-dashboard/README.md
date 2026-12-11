# 04 — Device Dashboard

## 1. Project Overview

Build a real-time, capability-aware Next.js 16 + React 19 dashboard that combines REST hydration with live WebSocket telemetry updates.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Hydrate initial UI state via REST or WS snapshot and apply live WebSocket deltas via a custom React hook (`use-telemetry.ts`).
- Render capability-aware UI cards so `ws28p` shows IMU metrics and `es3c28p` shows audio metrics cleanly.
- Handle Next.js Hot Module Replacement (HMR) without leaking duplicate WebSocket connections.

## 2. Core Concepts & Theory

### Hybrid REST + WebSocket State in React 19
Modern real-time dashboards combine two transport patterns for reliability:
- **Initial Snapshot + Live Delta:** On mount, `use-telemetry.ts` fetches the current snapshot and opens a WebSocket to `:3001`. Incoming messages merge into React state without full-page reloads.
- **HMR & Effect Cleanup:** In React 19 Strict Mode and Next.js development HMR, `useEffect` mounts, unmounts, and remounts. Returning a cleanup function that calls `ws.close()` prevents duplicate listeners and phantom telemetry.
- **Capability Gating:** Render explicit `"N/A (not supported on board)"` states when a capability bit is `0` rather than hiding or faking data.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   WS (:3001)     ┌──────────────────┐
│ ESP32-S3 Board   │ ───────────────► │   gateway.ts    │ ◄──────────────► │ use-telemetry.ts │
│ + serial-bridge  │                  │                 │   + /api/device  │ (React 19 Hook)  │
└──────────────────┘                  └─────────────────┘                  └────────┬─────────┘
                                                                                  │
                                                                                  ▼
                                                                         ┌──────────────────┐
                                                                         │  device-cards    │
                                                                         │ (Caps-Aware UI)  │
                                                                         └──────────────────┘
```

### Sequence Diagram

```
ESP32-S3          gateway.ts         use-telemetry.ts       device-cards.tsx
   |                  |                     |                      |
   |                  |<- WS subscribe -----|                      |
   |                  |-- snapshot -------->|-- state update ----->|
   |-- Imu / Audio -->|                     |                      |
   |                  |-- live delta ------>|-- merge state ------>| (live UI)
```

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/04-device-dashboard` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\04-device-dashboard   # (macOS/Linux: cd projects/04-device-dashboard)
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
cd projects\04-device-dashboard
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/04-device-dashboard` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `gateway.ts`: Dual REST/WS telemetry gateway.
- `hooks/use-telemetry.ts`: Manages WebSocket lifecycle, reconnects, and React state.
- `components/device-cards.tsx`: Displays `BoardInfo`, `BatteryStatus`, and board-specific sensor cards.

## 6. Expected Behavior & Output

- `http://127.0.0.1:3000` shows a live Tailwind CSS 4 dashboard updating smoothly as you tilt `ws28p` or speak near `es3c28p`.

## 7. Hands-On Experiments

- Edit a label in `components/device-cards.tsx` while the app is running to verify Next.js HMR reconnects cleanly.
- Switch boards (`ws28p` ↔ `es3c28p`) and observe the capability cards update automatically.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/04-device-dashboard` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
