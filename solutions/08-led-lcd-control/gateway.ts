import { startGateway } from "@robotos-workshop/device-gateway/server";
await startGateway("workshop_08_led_lcd", { allowLed: true, allowDraw: true });
