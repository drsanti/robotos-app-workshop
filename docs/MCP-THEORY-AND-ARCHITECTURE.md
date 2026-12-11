# Model Context Protocol (MCP): In-Depth Theory, History & Hardware Architecture

> **Hands-on Lab:** Ready to apply these concepts with a live ESP32-S3 board? Jump to [**Project 00 — Live Hardware Telemetry & Control via MCP**](../projects/00-llm-mcp-real-time/README.md).

---

## 1. History & Why MCP Exists

### The $M \times N$ Integration Problem
Before 2024, every AI application (chatbots, IDE assistants, desktop agents) invented its own custom plugin or function-calling format, and every tool or hardware bridge had to be wrapped separately for each AI app:

- **Before MCP ($M \times N$ custom integrations):** Connecting $M$ AI apps (Claude, ChatGPT/Codex, Cursor, VS Code) to $N$ systems (databases, Git, ESP32-S3 boards, simulators) required $M \times N$ custom adapters.
- **With MCP ($M + N$ open standard):** Each AI host implements **one** MCP client, and each tool/device exposes **one** MCP server. Any compliant host can immediately talk to any compliant server.

### Timeline & Adoption
- **Pre-MCP (2023–2024):** OpenAI introduced JSON function calling; LangChain, LlamaIndex, and vendor plugin ecosystems emerged, but tool definitions were fragmented and tightly coupled to each framework.
- **November 2024 — MCP Launch:** Anthropic open-sourced the **Model Context Protocol (MCP)** specification, SDKs, and reference servers, framing it as **"USB-C for AI applications"**—a single standardized connector between models and external context/tools.
- **2025–2026 — Ecosystem Standardization:** Rapid adoption across **Claude Desktop**, **Claude Code**, **OpenAI Codex**, **Cursor**, **Antigravity**, and **VS Code**, turning MCP into the universal interface for local developer tools, cloud APIs, and physical hardware.

---

## 2. Core Architecture & Roles

MCP uses a clean **client–server** architecture built on **JSON-RPC 2.0**:

```
┌─────────────────────────────────────────────────────────────┐
│ AI Host Application (Claude Desktop / Codex / Cursor / AGY) │
│                                                             │
│   ┌──────────────┐       ┌──────────────────────────────┐   │
│   │  LLM Engine  │ ◄───► │ MCP Client (1:1 per server)  │   │
│   └──────────────┘       └──────────────┬───────────────┘   │
└─────────────────────────────────────────┼───────────────────┘
                                          │ JSON-RPC 2.0 (stdio)
                                          ▼
                           ┌──────────────────────────────┐
                           │  MCP Server (robotos-mcp)    │
                           │  Tools · Resources · Prompts │
                           └──────────────┬───────────────┘
                                          │ Zenoh Mesh (:7447)
                                          ▼
                           ┌──────────────────────────────┐
                           │  serial-bridge ◄──► ESP32-S3 │
                           └──────────────────────────────┘
```

### The Three Actors
1. **Host:** The user-facing AI application (e.g., Claude Desktop, OpenAI Codex, Cursor, Antigravity). The Host manages UX, permissions/confirmations, and decides when to invoke tools.
2. **Client:** A protocol connector inside the Host that maintains a 1:1 stateful JSON-RPC session with one MCP Server.
3. **Server:** A lightweight, focused process (like `robotos-mcp.exe`) that exposes capabilities over MCP without knowing anything about which LLM model is calling it.

### Transports
- **`stdio` (Standard Input / Output):** The Host spawns the MCP Server as a local child process and exchanges newline-delimited JSON-RPC 2.0 messages over `stdin`/`stdout` (logs go to `stderr`). Ideal for local hardware, USB devices, and zero-network classroom setups.
- **Streamable HTTP / SSE:** Used for remote or shared network servers.

---

## 3. The Three MCP Primitives

MCP organizes everything a server offers into three distinct primitives—each with a different control model:

| Primitive | Who Controls It? | Purpose | RobotOS (`robotos-mcp`) Examples |
|---|---|---|---|
| **Tools** | **Model-controlled** | Executable functions with JSON Schema inputs/outputs (reads or side-effecting actions) | `board_list`, `board_info`, `get_imu`, `get_battery`, `led_fx`, `sound_play`, `display_draw`, `display_text` |
| **Resources** | **Application-controlled** | Read-only structured context identified by URI (like REST `GET` endpoints, optionally subscribable) | `robotos://boards`, `robotos://board/{robot}/info`, `robotos://board/{robot}/state`, `robotos://board/{robot}/log` |
| **Prompts** | **User-controlled** | Reusable prompt templates/workflows surfaced as slash commands or quick actions | `check_boards`, `explore_board`, `show_message`, `record_sound`, `light_show` |

---

## 4. Protocol Lifecycle (Step-by-Step JSON-RPC Flow)

Every MCP session follows a strict lifecycle:

1. **Capability Negotiation (`initialize`):**
   - Host sends `initialize` with its `protocolVersion` and client capabilities.
   - Server responds with its `serverInfo` (`robotos-mcp 0.3.0`) and supported primitives (`tools`, `resources`, `prompts`, `logging`).
   - Host sends `notifications/initialized`.
2. **Discovery (`tools/list`, `resources/list`, `prompts/list`):**
   - Host fetches the exact tool names, descriptions, and JSON Schemas so the LLM knows what parameters each hardware action expects.
3. **Execution (`tools/call`):**
   - When you ask *"Set the LED to rainbow"*, the LLM emits a structured `tools/call` for `led_fx`.
   - `robotos-mcp` checks **safety flags** (`--allow-actuators` / `--allow-all-board-writes`) and **board capabilities** (`BoardInfo.caps`), sends the command over the `:7447` mesh → `serial-bridge` → ESP32-S3, waits for the firmware `ACK`, and returns the JSON result to the LLM.
4. **Cancellation & Progress:**
   - Long-running operations (e.g., `mic_record`) support `notifications/progress` and `notifications/cancelled`.

---

## 5. Key Advantages & Engineering Trade-offs

### Advantages
1. **Write Once, Run in Any AI Host:** The exact same `robotos-mcp.exe` binary works in Claude Desktop, OpenAI Codex, Cursor, Claude Code, and Antigravity without changing a line of code.
2. **Self-Describing Schemas:** Because `tools/list` includes JSON Schema definitions and descriptions (e.g., `display_draw` documents `320×240`, body `y = 46..221`), the LLM learns valid coordinate bounds and color formats dynamically.
3. **Layered Safety & Least Privilege:**
   - Read-only mode (`--profile hw`) lets students inspect live sensors with zero risk of actuating hardware.
   - Write tiers (`--allow-actuators`, `--allow-config`, `--allow-reboot`, `--allow-all-board-writes`) and `--confirm` let instructors control what the AI is allowed to mutate.
4. **Hardware-Verified Ground Truth:** Tools wait for real `BoardInfo` capability checks and firmware `ACK`s—preventing the LLM from hallucinating success when a sensor is absent (`ws28p` vs `es3c28p`) or a command fails.

### Real-Time Engineering Trade-offs (LLM vs MCU)
- **What belongs on the MCU (ESP32-S3 FreeRTOS):** Hard real-time loops (100–1000 Hz IMU sampling, audio DMA, PID/motor control, on-device TFLite inference).
- **What belongs in the LLM via MCP:** High-level supervision, natural-language diagnostics, multi-step inspection, conditional orchestration (*"check battery, inspect logs, show status on TFT"*), and interactive prototyping.
- **Why Shared Mesh (`:7447`) Matters:** An LLM host spawns `robotos-mcp` as a child process, while students often want a live terminal monitor (`pnpm dev`) or UI (`robotos ui`) open at the same time. Using `serial-bridge` on `127.0.0.1:7447` lets **multiple** tools share one physical USB UART port cleanly.

---

## 6. Mapping Theory to Lab `00-llm-mcp-real-time`

| MCP Concept | Concrete Implementation in `projects/00-llm-mcp-real-time` |
|---|---|
| **MCP Server Binary** | `.host-bundle/bin/robotos-mcp.exe` (or `robotos-mcp` on macOS) |
| **Host Configuration** | [setup-mcp.ts](../projects/00-llm-mcp-real-time/setup-mcp.ts) generates configs for Claude Desktop, Codex, Cursor, Claude Code, and Antigravity |
| **Handshake & `tools/list` Verification** | [smoke-mcp.ts](../projects/00-llm-mcp-real-time/smoke-mcp.ts) runs raw JSON-RPC 2.0 `initialize`, `tools/list`, and `board_list` over `stdio` |
| **Shared Mesh & Live Observability** | [main.ts](../projects/00-llm-mcp-real-time/main.ts) (`pnpm dev`) starts `serial-bridge` on `:7447` and prints live `BoardInfo`, `BatteryStatus`, `Imu`, `AudioLevel`, and `Command ACK` frames |
| **Step-by-Step Practice & Prompts** | [projects/00-llm-mcp-real-time/README.md](../projects/00-llm-mcp-real-time/README.md) walks through 5 progressive exercises from discovery to closed-loop reasoning |
