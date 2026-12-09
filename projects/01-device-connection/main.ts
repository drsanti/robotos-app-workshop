import { openSdk } from "@robotos-workshop/device-gateway/sdk";
const sdk = await openSdk("workshop_01");
let stopping = false;
const stop = async () => { if (stopping) return; stopping = true; await sdk.close(); };
const exit = () => void stop().catch(error => { console.error(error); process.exitCode = 1; });
process.once("SIGINT", exit);
process.once("SIGTERM", exit);
try {
  // Learning task: add another subscriber; inspect its actual decoded fields.
  sdk.subscribe("board", data => console.log("BoardInfo:", data));
  sdk.subscribe("battery", data => console.log("BatteryStatus:", data));
  console.log(`Listening to robot ${sdk.robot}; Ctrl+C to exit.`);
} catch (error) { await stop(); throw error; }
