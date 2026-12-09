# Architecture and technology stack

## Stack

Node.js LTS (proposed Node 24 LTS), Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, lucide-react, pnpm workspace, Zod validation, ws WebSocket server, SQLite + Drizzle ORM, Vitest. Choose current compatible patched versions and commit an exact lockfile after the POC. Recharts for ordinary charts; uPlot for high-rate streams if needed; React Three Fiber for optional visualization; React Flow only if useful. Do not introduce unnecessary dependencies. No Docker, cloud, custom Next.js server, Redux or separate database server required.

```mermaid
flowchart TD
  UI[Next.js React browser] <-->|REST / WebSocket| WEB[Next.js Route Handlers]
  UI <-->|Live WebSocket| GW[Long-running Node.js Device Gateway]
  WEB <-->|Local HTTP| GW
  WEB <--> DB[(SQLite)]
  GW <--> SDK[ROBOTOS TypeScript SDK / native FFI / protobuf]
  INS[Existing robotos ui Inspector] --> MESH[ROBOTOS Zenoh mesh]
  SDK <--> MESH
  MESH <--> BR[Single serial-bridge]
  BR <-->|USB| MCU[Prebuilt ESP32-S3 reference firmware]
```

Next.js owns web pages, route handlers, application logic and persistence where appropriate. Gateway owns continuous subscriptions, device snapshots, command correlation, reconnect state, bounded live streams and native SDK lifecycle. It is a separate long-running Node process: Next dev HMR must not recreate hardware sessions. Gateway is not another middleware or a duplicate SDK. Expose meaningful subscriber/publisher and event-handler code in labs, not hide all student work in a shared black box. Browser never imports native FFI. Start both processes with one project command; cleanly stop both; bridge remains one independent owner.

Local-only defaults: Next 127.0.0.1:3000, gateway 127.0.0.1:3001, Inspector 127.0.0.1:4789, mesh loopback TCP 7447. Validate HTTP Host/Origin and WS origins; bounded payloads, command allowlist, Zod validation, no arbitrary topic/parameter forwarding. Avoid exposing hardware control to LAN/internet. Use appropriate CORS only if deliberately required; prefer same-origin REST via Next. Distinguish sent, accepted by middleware, MCU acknowledgement, physical confirmation and timeout. Only correlate ACK by a verified protocol identifier; if unavailable, report unconfirmed rather than invent success. No automatic retries for non-idempotent commands. Use bounded duration/volume and stop actions.

Snapshots carry actual board ID, capabilities, firmware/model identity if published, timestamp and freshness; online status is based on verified presence/data timeout, not TCP alone. Bound queues, chart buffers, WS clients, DB retention and sampling. Keep transport timestamps distinct from host receive time. Do not expose raw private recordings or credentials. No host inference masquerading as MCU output. Support arbitrary compatible classes by metadata, not tensor order; stale generation/missing mappings are invalidated. Unsupported capability or missing telemetry = explicit unavailable, not fabricated zero.

## UI

Use clean, compact dashboard layouts, accessible contrast and responsive design; clear online/offline/stale states, capability-aware panels, no decorative fake graphs. Light/dark themes may share components. Build only needed components. Use live measurements with units, source and freshness. Keep basic labs readable and focused.
