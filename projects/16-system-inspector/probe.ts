import { openSdk } from "@robotos-workshop/device-gateway/sdk";
const sdk = await openSdk("workshop_16_inspector_probe");
let count = 0;
let stopping = false;
const timer = setInterval(() => { console.log("Board messages in last 5 s:", count); count = 0; }, 5000);
async function stop() { if (stopping) return; stopping = true; clearInterval(timer); await sdk.close(); }
const exit = () => void stop().catch(e => { console.error(e); process.exitCode = 1; });
process.once("SIGINT", exit); process.once("SIGTERM", exit);
try { sdk.subscribe("board", data => { count++; console.log("Observed BoardInfo", data); }); }
catch(e) { await stop(); throw e; }
