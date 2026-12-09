# Layout

```text
robotos-app-workshop/
  README.md
  AGENTS.md
  GETTING-STARTED.md
  WORKSHOP.md
  package.json
  pnpm-workspace.yaml
  pnpm-lock.yaml
  firmware/manifest.json
  packages/
    robotos-sdk/
    device-gateway/
    ui/
    types/
    config/
  tools/
    serial-bridge/
    robotos-cli/
    doctor/
  poc/
    reference-device-dashboard/
  projects/
    01-device-connection/
    02-device-rest-api/
    03-websocket-server/
    04-device-dashboard/
    05-realtime-sensor-charts/
    06-device-visualizer/
    07-remote-audio-control/
    08-led-lcd-control/
    09-device-parameters/
    10-motion-ai-dashboard/
    11-speech-ai-dashboard/
    12-ai-action-mapping/
    13-sensor-data-logger/
    14-historical-analytics/
    15-smart-device-management/
    16-system-inspector/
    17-mcu-health-monitor/
    18-system-observability/
  solutions/
  docs/
```

Planned layout, not a claim that all files exist. Firmware manifest pins approved Workshop 1 binary artifacts by source revision/board/hash; fetch or bundle exact bytes using the original flash tool. Native SDK and bridge artifacts must be approved and pinned, with license notices. Do not vendor another firmware source tree. Avoid Git LFS requirements for participant setup unless tested.

Each web project contains package.json, README, next.config.ts, tsconfig.json, app/layout.tsx, app/page.tsx, app/globals.css, relevant app/api route handlers, components/, hooks/, server/ and lib/ as needed. Backend-only labs use simple TypeScript CLI or gateway files. Provide matching solution directory or an independently runnable complete solution in the same project. Each has own state/database and script; use root pnpm install once, then open any folder in VS Code and run pnpm dev. No dependency on previously built/started labs. Keep local package dependencies resolvable from the workspace and provide standalone export only if tested.

POC is an integration checkpoint, not a nineteenth curriculum project. Do not fill repository with empty scaffolds; add working projects in batches with corresponding README and tests.
