# 09 — Device Parameters

## 1. Project Overview

Read and update runtime firmware parameters (such as `mic.gain`) from Next.js (`POST /api/param`) using `ParamCmd` and `ParamEvent`.

- **Supported Boards:** Both (`ws28p`, `es3c28p`; `mic.gain` on `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Understand runtime parameter reflection without reflashing firmware.
- Handle asynchronous `ParamCmd` → `ParamEvent` confirmation loops.
- Keep parameter cache synchronized across multiple UI clients.

## 2. Core Concepts & Theory

### Runtime Parameter Store (ParamCmd / ParamEvent)
Hardcoding gains, thresholds, or intervals in firmware requires recompiling for every tuning change:
- **Command/Event Pattern:** The host sends `ParamCmd` (key + typed value). The firmware validates, applies the setting (e.g., `mic.gain = 75`), and broadcasts `ParamEvent` back to the mesh.
- **Single Source of Truth:** Updating the gateway parameter cache from `ParamEvent` guarantees that even if another tool (`robotos ui`) changes a parameter, your web UI stays in sync.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   POST /api/param┌──────────────────┐
│ ESP32-S3 Board   │ ◄──────────────► │   gateway.ts    │ ◄─────────────── │ param-editor.tsx │
│ (mic.gain, etc.) │  ParamCmd/Event  │ (Param Cache)   │   key + value    │ (Live Config UI) │
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
param-editor      POST /api/param      gateway.ts        ESP32-S3
   |                     |                 |                |
   |-- mic.gain = 75 --->|                 |                |
   |                     |-- setParam ---->|                |
   |                     |                 |-- ParamCmd --->| (apply)
   |                     |                 |<- ParamEvent --|
   |<- updated params ---|<- update cache -|                |
```

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/09-device-parameters` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\09-device-parameters   # (macOS/Linux: cd projects/09-device-parameters)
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
cd projects\09-device-parameters
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/09-device-parameters` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `app/api/param/route.ts` & `app/api/device/route.ts`: Parameter read/write endpoints.
- `components/param-editor.tsx`: Interactive parameter editor displaying current confirmed values.

## 6. Expected Behavior & Output

- Updating `mic.gain` (e.g., to `75` on `ES3C28P`) sends `ParamCmd`, receives `ParamEvent`, and updates the confirmed value in the UI.

## 7. Hands-On Experiments

- Change `mic.gain` from `30` to `85` on `ES3C28P` while watching `AudioLevel` sensitivity change in real time.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/09-device-parameters` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
