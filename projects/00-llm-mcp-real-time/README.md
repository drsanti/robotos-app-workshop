# 00 — Live Hardware Telemetry & Control via MCP (Claude Desktop, Codex, Cursor, Antigravity)

![00 — Live Hardware Telemetry & Control via MCP](./infographic.png)

## 1. Project Overview

Connect **AI assistants** (**Claude Desktop**, **OpenAI Codex**, **Cursor**, **Claude Code**, **Antigravity**) directly to a live **ESP32-S3** board using the **Model Context Protocol (`robotos-mcp`)**. Students will ask an LLM in plain English to read real-time sensor telemetry (IMU, battery, audio levels, parameters) and control physical actuators (RGB LEDs, speaker/buzzer, LCD screen, microphone) with hardware acknowledgement (`ACK`).

- **Supported Boards:** Both (`ws28p` for IMU/Battery/Button, `es3c28p` for Mic/Audio/LED/Display/Battery)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`, and `.host-bundle` (run `pnpm --dir ../.. run fetch-bundle` once after `git clone` to download `serial-bridge`, `robotos`, `robotos-mcp`, and SDK files from GitHub Releases). **No ESP-IDF or Rust installation is required.**

### Learning Objectives
- Understand how **MCP** exposes physical hardware as structured **Tools**, **Resources**, and **Prompts** over `stdio`.
- Understand how `serial-bridge` shares one USB serial port over the local ROBOTOS mesh (`127.0.0.1:7447`) so both your terminal monitor and the LLM host can talk to the board simultaneously without port conflicts.
- Practice safe, capability-aware hardware automation using natural language prompts.

---

## 2. Core Concepts & Theory

> **In-Depth Theory Guide:** For a complete deep dive into MCP history ($M \times N$ problem), JSON-RPC 2.0 lifecycle, Tools vs. Resources vs. Prompts, safety tiers, and LLM-vs-MCU real-time trade-offs, read [**MCP Theory, History & Hardware Architecture**](../../docs/MCP-THEORY-AND-ARCHITECTURE.md).

### Why MCP + Shared Mesh (`:7447`)?
Only **one** process can open a USB COM/tty serial port at a time:
1. **Shared Mesh Mode (Recommended for Classrooms):** `pnpm dev` launches `serial-bridge` on `127.0.0.1:7447` plus a live terminal telemetry monitor (`main.ts`). When Claude Desktop or Codex launches `robotos-mcp`, `robotos-mcp` joins the `:7447` mesh instead of fighting for the USB port—so students can watch every sensor reading and hardware `ACK` in their terminal as the AI acts.
2. **Direct USB Mode (Zero-Terminal):** If no `serial-bridge` is running, `robotos-mcp` (`--bridge auto`) automatically detects and opens the plugged-in USB board by itself.

### MCP Safety Tiers
`robotos-mcp` gates write capabilities via CLI flags so you can start read-only and enable actuation intentionally:
- `--profile hw` — Read-only board discovery & telemetry (`board_list`, `board_info`, `board_read`, `get_imu`, `get_battery`, `param_get`).
- `--allow-actuators` — Enables physical outputs (`led_set`, `led_fx`, `sound_play`, `display_text`, `display_draw`, `mic_record`).
- `--allow-all-board-writes` — Enables actuators + parameters/time sync/Wi-Fi config (`param_set`, `time_sync`, `board_reboot`).

---

## 3. Architecture & Sequence Diagrams

### Block Diagram

```
┌──────────────────┐   USB Serial   ┌─────────────────┐   Mesh (:7447)   ┌────────────────────────┐
│ ESP32-S3 Board   │ ─────────────► │  serial-bridge  │ ◄──────────────► │  robotos-mcp (stdio)   │
│ (ws28p / es3c28p)│  Telemetry/ACK │  (owns UART)    │   Zenoh Pub/Sub  │  Tools & Resources     │
└──────────────────┘                └────────┬────────┘                  └───────────┬────────────┘
                                             │                                       │ JSON-RPC (stdio)
                                             ▼                                       ▼
                                    ┌─────────────────┐                  ┌────────────────────────┐
                                    │ main.ts (CLI)   │                  │ Claude Desktop / Codex │
                                    │ Live Monitor    │                  │ Cursor / Claude Code   │
                                    └─────────────────┘                  └────────────────────────┘
```

### Sequence Diagram

```
User (Natural Language)     Claude / Codex         robotos-mcp          serial-bridge        ESP32-S3
         |                        |                     |                    |                   |
         |-- "Read IMU & blink" ->|                     |                    |                   |
         |                        |-- tools/call ------>|                    |                   |
         |                        |   get_imu           |-- Mesh Sub ------->|                   |
         |                        |                     |<-- Imu frame ------|<-- Imu frame -----|
         |                        |-- tools/call ------>|                    |                   |
         |                        |   led_fx(rainbow)   |-- Mesh Pub ------->|-- Cmd + CRC ----->|
         |                        |                     |<-- Command ACK ----|<-- ACK (ok) ------|
         |<-- "Tilted + LED on!" -|<-- JSON result -----|                    |                   |
```

---

## 4. Step-by-Step Lab Sheet

> [!IMPORTANT]
> Always `cd` into the project directory before running any `pnpm` command.

### Step 1 — Enter the Lab Directory & Install Dependencies
Open a terminal at the repository root (`robotos-app-workshop`) and change into this lab folder:

```powershell
cd projects\00-llm-mcp-real-time   # (macOS/Linux: cd projects/00-llm-mcp-real-time)
```

Install dependencies (run once):

```powershell
pnpm install
```

### Step 2 — Start the Live Telemetry Monitor (`pnpm dev`)
Plug in your ESP32-S3 board via USB-C and run:

```powershell
pnpm dev
```

**What this does:**
1. Starts `serial-bridge` (`--port auto --cmd-topic all`) on `127.0.0.1:7447`.
2. Launches `main.ts` to print live `BoardInfo`, `BatteryStatus`, `Imu` (1 Hz), `AudioLevel` (1 Hz), and `Command ACK` messages.

Keep this terminal running so you can watch live telemetry and see every command the AI sends!

### Step 3 — Generate Your MCP Host Configuration
Open a **second terminal** at the repository root (`robotos-app-workshop`) and run:

```powershell
cd projects\00-llm-mcp-real-time   # (macOS/Linux: cd projects/00-llm-mcp-real-time)
pnpm run setup-mcp
```

This prints exact, copy-paste-ready configuration snippets with the absolute path to `robotos-mcp` on your machine.

*(Optional)* Automatically merge the `robotos` server entry into your local config file:
- **Claude Desktop:** `pnpm run setup-mcp -- --write-claude`
- **Cursor:** `pnpm run setup-mcp -- --write-cursor`
- **Antigravity:** `pnpm run setup-mcp -- --write-antigravity`

### Step 4 — Connect Your AI Client

Choose any MCP-compatible host below:

#### Option A: Claude Desktop
Open your `claude_desktop_config.json`:
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

Paste the `mcpServers.robotos` JSON printed by `pnpm run setup-mcp`, then **fully quit and reopen Claude Desktop**.

#### Option B: OpenAI Codex
Open your Codex config file:
- **Windows:** `%USERPROFILE%\.codex\config.toml` (e.g. `C:\Users\<your-name>\.codex\config.toml`)
- **macOS / Linux:** `~/.codex/config.toml`

Paste the `[mcp_servers.robotos]` TOML block printed by `pnpm run setup-mcp`, then start a new Codex session.

#### Option C: Cursor
Open your Cursor MCP config file:
- **Windows:** `%USERPROFILE%\.cursor\mcp.json` (or `.cursor\mcp.json` in the workspace)
- **macOS / Linux:** `~/.cursor/mcp.json`

Paste the `mcpServers.robotos` JSON printed by `pnpm run setup-mcp`, then toggle `robotos` in Cursor MCP settings.

#### Option D: Claude Code CLI
Run the `claude mcp add robotos ...` command printed by `pnpm run setup-mcp`.

#### Option E: Antigravity
Open your Antigravity MCP config file (or run `pnpm run setup-mcp -- --write-antigravity`):
- **Windows:** `%USERPROFILE%\.gemini\antigravity\mcp_config.json`
- **macOS / Linux:** `~/.gemini/antigravity/mcp_config.json`

Paste the `mcpServers.robotos` JSON printed by `pnpm run setup-mcp` (or add it in Antigravity **MCP Servers → Manage → Raw Config**), then reload/reconnect the `robotos` server.

### Step 5 — Verify the MCP Server (Automated Smoke Test)
In your second terminal, verify that `robotos-mcp` starts cleanly over stdio and exposes its hardware tools:

```powershell
pnpm run smoke
```

Expected output:
```text
PASS initialize: {"name":"robotos-mcp","version":"..."}
PASS tools/list (... tools available): board_list, board_info, board_read, get_imu, get_battery, led_fx, sound_play, display_text
PASS board_list: ...
```

---

## 5. Classroom Live Demo & Prompt Cookbook

Once your AI client is connected, try these prompts in order while watching your `pnpm dev` terminal and the physical board:

### Exercise 1 — Board Discovery & Health Check
> **Prompt:** *"List all connected RobotOS boards, check their firmware version, capabilities, and battery level."*

- **Tools called:** `board_list`, `board_info`, `get_battery`
- **What to observe:** The AI identifies whether you plugged in a `ws28p` (IMU) or `es3c28p` (Mic + LED + Display) and reports real values.

### Exercise 2 — Read Live Sensor Telemetry
> **Prompt:** *"Read the live IMU acceleration and gyro from board 01 (or audio level if it's es3c28p), and explain the board's current orientation."*

- **Tools called:** `get_imu` or `board_read`
- **What to observe:** Tilt the board in your hand and ask again—the AI reads fresh real-time values from the board.

### Exercise 3 — Actuate LEDs & Sound (`es3c28p`)
> **Prompt:** *"Set the board's RGB LED to a cyan-to-magenta rainbow effect, then play a short confirmation tone."*

- **Tools called:** `led_fx`, `sound_play`
- **What to observe:** The physical LED lights up, the speaker plays a chime, and your `pnpm dev` terminal prints `[Command ACK]`.

### Exercise 4 — TFT Screen Drawing & Text (`es3c28p` / `ws28p` TFT)
> **Prompt:** *"Switch to the HOST page on the 320×240 TFT screen, draw a cyan rectangle and a yellow circle in the body area (y 46–221), and write 'Hello from MCP!' inside it."*

- **Tools called:** `display_page`, `display_draw`, `display_text`, `display_pages`
- **What to observe:** The board's TFT LCD switches to the HOST tab (`320×240`, drawable body `y = 46..221`) and renders the shapes and text in real time.

### Exercise 5 — Closed-Loop Reasoning
> **Prompt:** *"Read the current battery and sensor status; if battery is above 20%, pulse the LED green twice, otherwise blink red."*

- **What to observe:** The LLM inspects live telemetry first, reasons about the condition, and issues the matching hardware command.

---

## 6. Troubleshooting & Virtual Board Mode

- **No physical board with you?** You can still run the entire MCP demo using virtual boards:
  ```powershell
  $env:ROBOTOS_LISTEN="tcp/127.0.0.1:7447"; $env:ROBOTOS_MULTICAST="0"
  ..\..\.host-bundle\bin\serial-bridge.exe --fake ws28p --fake es3c28p --no-ports
  ```
- **COM port busy / Access Denied:** Remember that only one program can open the serial port. If you already ran `pnpm dev`, make sure `robotos-mcp` has `ROBOTOS_CONNECT=tcp/127.0.0.1:7447` in its `env` so it shares the `serial-bridge` mesh instead of trying to reopen the COM port.
- **Claude Desktop doesn't show the hammer/tools icon:** Fully quit Claude Desktop from the system tray/menu bar and relaunch it after editing `claude_desktop_config.json`.
