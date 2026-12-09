import { startGateway } from "@robotos-workshop/device-gateway/server";
await startGateway("workshop_15_capstone", {
  allowAudio: true,
  allowLed: true,
  allowDraw: true,
  allowParams: true
});
