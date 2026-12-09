import { openSdk } from "@robotos-workshop/device-gateway/sdk";

const sdk = await openSdk("workshop_01");
let stopping = false;
const keepAlive = setInterval(() => {}, 60_000);
const stop = async () => { if (stopping) return; stopping = true; clearInterval(keepAlive); await sdk.close(); };
const exit = () => void stop().catch(error => { console.error(error); process.exitCode = 1; });
process.once("SIGINT", exit);
process.once("SIGTERM", exit);

try {
  sdk.subscribe("board", data => console.log("BoardInfo:", data));
  // TODO(student): Subscribe to "battery" (and "imu" on WS28P or "mic" on ES3C28P) and print decoded fields.
  console.log(`Listening to robot ${sdk.robot} (starter); Ctrl+C to exit.`);
} catch (error) { await stop(); throw error; }
