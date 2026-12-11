# เอกสารเนื้อหาสไลด์บรรยาย 30 หน้า: `robotos-app-workshop` (Full-Stack Physical AI)

เอกสารนี้เป็น **ต้นฉบับเนื้อหา (Content Specification)** สำหรับผู้สอนและสำหรับ **Ternion Presenter AI Agent** (หรือ Import ผ่าน [`workshop-slides.json`](workshop-slides.json) ตาม `docs/ai/external-ai-deck-guide.md`) โดยครอบคลุม **Workshop 2 ทั้ง 18 Labs (180 นาที)** ควบคู่กับทฤษฎีเบื้องหลังและโค้ดจริง

---

## กฎกลางและ Baseline ที่ห้ามคลาดเคลื่อน

- **Required Firmware:** `robotos-fw/0.4.1-rc1` (Protocol `v3`) บน `WS28P` (6-Axis IMU, `caps=60`) และ `ES3C28P` (Mic + Speaker, `caps=51`)
- **Stack:** Node.js 24 LTS, TypeScript, Next.js 16 App Router, React 19, Tailwind CSS 4, `pnpm`, `ws`, `node:sqlite` (WAL)
- **3-Terminal Workflow:**
  1. Terminal 1 (`serial-bridge`): `$env:ROBOTOS_LISTEN="tcp/127.0.0.1:7447"`, `serial-bridge --port COM17 --cmd-topic all`
  2. Terminal 2 (App): `. ..\..\tools\setup-env.ps1`, `pnpm --dir ../.. run doctor`, `pnpm dev`
  3. Terminal 3 (Inspector): `robotos ui --port 4789`
- **กติกา Ternion Presenter:** ห้ามใช้ `layout` เดิมซ้ำ 3 หน้าติดกัน, สไลด์ `code` ยาวไม่เกิน **14 บรรทัด**, ทุกหน้ามี `notes` ภาษาไทย

---

## รายละเอียดทั้ง 30 สไลด์

### Slide 1 — ปก (Title)
- **Layout:** `title`
- **Title:** `ROBOTOS App Workshop: Full-Stack Physical AI`
- **Subtitle:** `เชื่อมโลกกายภาพสู่ Node.js, Next.js 16 & React 19 (18 Labs · 180 นาที)`
- **Speaker Notes:** ยินดีต้อนรับสู่ Workshop ที่ 2 ครับ วันนี้เราจะนำบอร์ด ESP32-S3 ที่รันเฟิร์มแวร์ robotos-fw/0.4.1-rc1 มาต่อยอดสร้างเว็บและระบบ Full-Stack จริง 18 โปรเจกต์โดยไม่ต้องเขียนโค้ด C หรือใช้ ESP-IDF เลย

### Slide 2 — ทำไมไม่เปิด Serial Port ใน Next.js โดยตรง?
- **Layout:** `statement`
- **Eyebrow:** `Architecture · Why a Separate Gateway?`
- **Statement:** `Next.js มี HMR ที่รีโหลดโค้ดบ่อยและ HTTP Route ทำงานแบบ Stateless — การเปิด COM Port หรือ FFI ใน Route Handler จะทำให้พอร์ตค้างและหลุดทุกครั้งที่เซฟไฟล์`
- **Speaker Notes:** นี่คือเหตุผลทางสถาปัตยกรรมที่สำคัญที่สุดครับ เราจึงแยก serial-bridge ออกมาถือพอร์ต USB และให้ gateway.ts ถือการเชื่อมต่อ Mesh ระยะยาวแทน

### Slide 3 — สถาปัตยกรรม 4 ชั้น (Block Diagram)
- **Layout:** `diagram` (`node_shape: "rect"`, `direction: "horizontal"`)
- **Title:** `สถาปัตยกรรม Full-Stack ของ ROBOTOS App Workshop`
- **Boxes:** `ESP32-S3 (0.4.1-rc1)`, `serial-bridge`, `ROBOTOS Mesh (:7447)`, `gateway.ts (:3001)`, `Next.js 16 UI (:3000)`
- **Links:** `0>1:COBS/Protobuf`, `1>2:Pub/Sub`, `2>3:SDK/FFI`, `3>4:WS + REST`
- **Caption:** `robotos ui (:4789) สามารถเกาะ Mesh :7447 ดูข้อมูลคู่ขนานได้โดยไม่แย่งพอร์ต COM`
- **Speaker Notes:** ดูภาพรวม 4 ชั้นครับ serial-bridge เป็นเจ้าของพอร์ต USB เพียงตัวเดียว แล้วกระจายข้อมูลผ่าน Mesh :7447 ให้ทั้ง gateway.ts และ robotos ui ใช้งานพร้อมกัน

### Slide 4 — รู้จักบอร์ดและการปรับตัวตาม Capability
- **Layout:** `two_column` (`reveal: "fade"`)
- **Title:** `Hardware Baseline: WS28P vs ES3C28P`
- **Left (`WS28P (IMU · caps=60)`):** มี 6-Axis IMU, Switch และ RGB LED สำหรับ Lab แสดงท่าทาง, กราฟความเร่ง และ Motion AI (`0x2E`) แต่ไม่มีไมโครโฟน/ลำโพง
- **Right (`ES3C28P (Audio · caps=51)`):** มีไมโครโฟน, ลำโพง และ RGB LED สำหรับ Lab เสียง (`WaveCmd 0x83`), `mic.gain`, และ Speech KWS/VAD AI แต่ไม่มี IMU
- **Speaker Notes:** แอปที่ดีต้องอ่าน BoardInfo.caps เพื่อปรับ UI ตามบอร์ดจริง และแสดง N/A อย่างตรงไปตรงมาเมื่อไม่มีเซนเซอร์นั้น ห้ามปลอมตัวเลขเด็ดขาด

### Slide 5 — ขั้นตอนรันจริงแบบ 3 Terminals
- **Layout:** `icon_grid` (`reveal: "rise"`)
- **Title:** `3-Terminal Workflow สำหรับทุก Lab`
- **Items:**
  1. `Usb` | **Terminal 1: Bridge** | รัน `serial-bridge --port COM17 --cmd-topic all` (`ROBOTOS_LISTEN=:7447`)
  2. `Terminal` | **Terminal 2: App** | โหลด `setup-env.ps1`, เช็ก `doctor` (6/6 PASS), รัน `pnpm dev`
  3. `Eye` | **Terminal 3: Inspector** | รัน `robotos ui --port 4789` ดู Node และ Topic สดๆ ผ่าน Browser
  4. `Check` | **Clean Stop** | กด `Ctrl+C` ใน Terminal 2 ก่อนสลับ Lab (Terminal 1 เปิดค้างไว้ได้)
- **Speaker Notes:** จำสูตร 3 Terminals นี้ไว้ครับ Terminal 1 เปิดค้างไว้ได้เลย ส่วน Terminal 2 เอาไว้สลับรัน Lab 01 ถึง 18

### Slide 6 — Lab 01: Typed Pub/Sub & Explicit Absence
- **Layout:** `code` (`language: "typescript"`)
- **Title:** `Lab 01 (Device Connection): รับข้อมูลจริงแบบ Typed Pub/Sub`
- **Code (11 บรรทัด):**
```ts
const gw = createDeviceGateway({ robotId: "01" });
gw.on("telemetry", (snap) => {
  console.log("Board:", snap.board?.model ?? "waiting");
  console.log("Battery:", snap.battery?.percent ?? "N/A");
  if (snap.imu) console.log("IMU ax:", snap.imu.acceleration[0]);
});
await gw.start();
```
- **Highlight:** `[2, 3, 5]`
- **Caption:** `หากข้อมูลยังไม่มาหรือบอร์ดไม่มีเซนเซอร์ ค่าจะเป็น null/N/A ไม่มีการสร้างข้อมูลจำลอง`
- **Speaker Notes:** ใน Lab 01 ผู้เรียนจะได้ต่อ Node.js CLI เข้ากับ gateway และฝึกอ่าน BoardInfo, BatteryStatus และความสามารถของบอร์ดจริง

### Slide 7 — Lab 02: State Snapshot Caching & REST API
- **Layout:** `diagram` (`node_shape: "server"`, `direction: "horizontal"`)
- **Title:** `Lab 02 (Device REST API): Snapshot Caching vs Per-Request`
- **Boxes:** `gateway.ts (Memory Snapshot)`, `GET /api/device (no-store)`, `React UI (Poll 1 Hz)`
- **Links:** `0>1:http://127.0.0.1:3001/snapshot`, `1>2:JSON 200 OK`
- **Caption:** `Next.js Route Handler อ่านจาก Snapshot ในหน่วยความจำภายในเสี้ยววินาที ไม่ต้องต่อ FFI ใหม่ทุกครั้ง`
- **Speaker Notes:** Lab 02 สอนให้เห็นว่า Next.js Route Handler ไม่ควรต่อ Mesh เอง แต่ควร fetch Snapshot ล่าสุดจาก gateway.ts พร้อม Cache-Control: no-store

### Slide 8 — Lab 02 Code: Next.js App Router Handler
- **Layout:** `code` (`language: "typescript"`)
- **Title:** `Lab 02 Code: GET /api/device`
- **Code (11 บรรทัด):**
```ts
export async function GET() {
  try {
    const r = await fetch("http://127.0.0.1:3001/snapshot", {
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (!r.ok) throw new Error("Gateway unavailable");
    return Response.json(await r.json(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Device gateway unavailable" }, { status: 503 });
  }
}
```
- **Highlight:** `[3, 4, 5, 8]`
- **Caption:** `AbortSignal.timeout(2000) ป้องกันคำขอค้างเมื่อ Gateway หยุดทำงาน`
- **Speaker Notes:** นี่คือโค้ดจริงใน Lab 02 ครับ สังเกตการใช้ no-store และ timeout 2 วินาทีเพื่อความปลอดภัย

### Slide 9 — Lab 03–04: REST Polling vs WebSocket Push
- **Layout:** `two_column` (`reveal: "fly_left"`)
- **Title:** `Lab 03–04: ทำไมต้องขยับจาก Polling ไป WebSocket?`
- **Left (`HTTP Polling (Lab 02)`):** ยิง request ซ้ำทุก 1 วินาที เสีย overhead ของ HTTP header และความหน่วงสูง ไม่เหมาะกับเซนเซอร์ 20–50 Hz
- **Right (`WebSocket Push + Hydration (Lab 03–04)`):** เชื่อมครั้งเดียวที่ `:3001` รับ `snapshot` ทันทีที่ต่อติด แล้วรับเฉพาะ delta ที่เปลี่ยน พร้อม cleanup `ws.close()` ตอน HMR
- **Speaker Notes:** ใน Lab 03 เราสร้าง WS Server/Client และใน Lab 04 เรานำมาทำ Dashboard บน React 19 โดยต้องคืนค่า cleanup function ใน useEffect เพื่อกัน WS รั่วตอน HMR

### Slide 10 — Lab 05: Ring Buffer สำหรับกราฟ 50 Hz
- **Layout:** `icon_grid` (`reveal: "zoom"`)
- **Title:** `Lab 05 (Realtime Charts): เทคนิควาดกราฟความถี่สูง`
- **Items:**
  1. `Database` | **Bounded Ring Buffer** | เก็บเฉพาะ *N* จุดล่าสุด (เช่น 120 จุด) ใช้ RAM คงที่ตลอดเวลา
  2. `ChartLine` | **Zero-Dep SVG Polyline** | แปลงพิกัดเป็น `<polyline>` เส้นเดียว คมชัดและไม่สร้าง DOM หนัก
  3. `Activity` | **50 Hz IMU Stream** | เห็นค่า `ax, ay, az` เปลี่ยนทันทีเมื่อเอียงหรือเขย่าบอร์ด `WS28P`
- **Speaker Notes:** ถ้า push ข้อมูลลง Array ไปเรื่อยๆ โดยไม่ตัดทิ้ง เบราว์เซอร์จะช้าลงภายในไม่กี่นาที Lab 05 จึงใช้ Ring Buffer ขนาดคงที่ครับ

### Slide 11 — Lab 06: คำนวณมุมเอียงบอร์ด (3D Visualizer)
- **Layout:** `equation`
- **Title:** `Lab 06 (Device Visualizer): คำนวณ Pitch & Roll จากแรงโน้มถ่วง`
- **LaTeX:** `\text{pitch} = \operatorname{atan2}(-a_x, \sqrt{a_y^2 + a_z^2}), \quad \text{roll} = \operatorname{atan2}(a_y, a_z)`
- **Caption:** `แปลงเวกเตอร์แรงโน้มถ่วง 3 แกนเป็นองศา แล้วขับ CSS 3D Transform (rotateX / rotateY) บน React`
- **Speaker Notes:** ใน Lab 06 เรานำสมการเดียวกับฝั่ง Firmware มาคำนวณบน Frontend เพื่อหมุนโมเดลบอร์ดเสมือนจริงตามมือผู้เรียนครับ

### Slide 12 — Lab 07: Bounded Hardware Actuation
- **Layout:** `statement`
- **Eyebrow:** `Lab 07 · Safe Remote Audio Control`
- **Statement:** `ห้ามส่งค่าจากเบราว์เซอร์ลงฮาร์ดแวร์โดยไม่ตรวจขอบเขต — Server API ต้องตรวจ Range (freq, duration, amp) และรอ CmdAck จริงจากบอร์ด`
- **Speaker Notes:** เมื่อแอปเริ่มสั่งงานฮาร์ดแวร์ได้ เช่น ลำโพงใน Lab 07 ความปลอดภัยต้องมาก่อนครับ ต้องมี Guardrail ฝั่ง Server และรอ CmdAck ยืนยัน

### Slide 13 — Lab 07 Code: ตรวจ Bounds ก่อนส่ง `WaveCmd (0x83)`
- **Layout:** `code` (`language: "typescript"`)
- **Title:** `Lab 07 Code: Server-Side Guardrails + CmdAck`
- **Code (11 บรรทัด):**
```ts
if (freqHz < 100 || freqHz > 4000 || durationMs < 20 || durationMs > 2000) {
  return Response.json({ error: "Out of safe bounds" }, { status: 400 });
}
const ack = await sendWaveCmd({ freqHz, durationMs, amplitude });
return Response.json({ ok: ack.ok, status: ack.status });
```
- **Highlight:** `[1, 2, 4]`
- **Caption:** `ทดสอบด้วย pnpm test (audio.test.mjs) เพื่อยืนยันว่าปฏิเสธค่าเกินขอบเขตและ free-run เสมอ`
- **Speaker Notes:** โค้ดนี้ทดสอบจริงใน audio.test.mjs ครับ หากความถี่หรือระยะเวลาเกินกำหนดจะโดนปฏิเสธด้วย HTTP 400 ทันที

### Slide 14 — Lab 08–09: Device Shadow & Runtime Parameters
- **Layout:** `diagram` (`node_shape: "chip"`, `direction: "horizontal"`)
- **Title:** `Lab 08–09: Device Shadow (LED/LCD) & ParamCmd/ParamEvent`
- **Boxes:** `UI (Desired State)`, `POST /api/led|param`, `ESP32-S3 (Apply)`, `CmdAck / ParamEvent`, `Gateway Shadow Cache`
- **Links:** `0>1:Request`, `1>2:0x8* Frame`, `2>3:Confirm`, `3>4:Update Shadow`
- **Caption:** `อัปเดต Shadow State เมื่อบอร์ดตอบ Ack/ParamEvent เท่านั้น และปรับ mic.gain=75 ได้โดยไม่ต้อง Flash ใหม่`
- **Speaker Notes:** Lab 08 สอนเรื่อง Device Shadow ส่วน Lab 09 สอนการปรับค่า Runtime Parameter เช่น mic.gain แบบสดๆ ครับ

### Slide 15 — TinyML Edge Inference (`0x2E MLEV`)
- **Layout:** `two_column` (`reveal: "fade"`)
- **Title:** `Labs 10–11: ทำไมประมวลผล AI บน ESP32-S3?`
- **Left (`Raw Streaming 16 kHz / 50 Hz`):** ส่งข้อมูลดิบทั้งหมดขึ้น Cloud กินแบนด์วิดท์สูง หน่วง และไม่เป็นส่วนตัว
- **Right (`On-Device Inference (0x2E MLEV)`):** บอร์ดรันโมเดล TinyML เอง แล้วส่งเฉพาะ `ClassificationEvent` (`label`, `confidence`, `model_id`) ผ่าน `serial-bridge`
- **Speaker Notes:** ใน Lab 10 (Motion AI บน WS28P) และ Lab 11 (Speech KWS/VAD บน ES3C28P) บอร์ดเป็นคนรัน AI เองแล้วส่งผลลัพธ์ขนาดเล็กมากขึ้นมาให้ Dashboard ครับ

### Slide 16 — Lab 12: AI Action Mapping & Cooldown
- **Layout:** `diagram` (`node_shape: "diamond"`, `direction: "horizontal"`)
- **Title:** `Lab 12: Event-Driven Rule Engine (Confidence + Cooldown)`
- **Boxes:** `ClassificationEvent`, `conf >= threshold?`, `cooldown elapsed?`, `WaveCmd / LedCmd`
- **Links:** `0>1:AI Event`, `1>2:Yes`, `2>3:Trigger Once`
- **Caption:** `ป้องกันเสียงหรือไฟกระพริบยิงซ้ำรัวๆ เมื่อคำพูดหรือท่าทางค้างอยู่หลายเฟรมต่อเนื่อง`
- **Speaker Notes:** Lab 12 เชื่อมผลจาก AI กลับไปสั่ง Actuator โดยมี Confidence Gate และ Cooldown Timer เป็นตัวกันสั่งงานซ้ำซ้อนครับ

### Slide 17 — Lab 13: SQLite WAL Mode Logger
- **Layout:** `icon_grid` (`reveal: "rise"`)
- **Title:** `Lab 13 (Sensor Data Logger): node:sqlite ในโหมด WAL`
- **Items:**
  1. `Database` | **Built-in `node:sqlite`** | ไม่ต้องติดตั้ง Database Server แยก ใช้ไฟล์ SQLite เดียวจบ
  2. `Zap` | **PRAGMA journal_mode=WAL** | เขียน Telemetry 50 Hz พร้อมอ่าน Export CSV/JSON โดยไม่ติด Lock
  3. `FileText` | **Session Export** | ดาวน์โหลดข้อมูลจริงผ่าน `GET /api/export` ไปวิเคราะห์ต่อได้ทันที
- **Speaker Notes:** Node 24 มี node:sqlite มาให้ในตัวครับ เมื่อเปิด WAL Mode ก็สามารถเขียนข้อมูลเซนเซอร์พร้อมกับ Export CSV ได้อย่างราบรื่น

### Slide 18 — Lab 14: Hot Path vs Cold Path Analytics
- **Layout:** `table`
- **Title:** `Lab 14 (Historical Analytics): Hot Path vs Cold Path`
- **Columns:** `เส้นทาง`, `เทคโนโลยี`, `หน้าที่หลัก`
- **Rows:**
  - `Hot Path` | `WebSocket (:3001)` | `แสดงค่าปัจจุบัน (< 50 ms)`
  - `Cold Path` | `SQLite + SQL GROUP BY` | `คำนวณ MIN / MAX / AVG ตามช่วงเวลา`
  - `API` | `GET /api/analytics` | `ส่งสรุป Time-Buckets ให้ React วาดกราฟ`
- **Caption:** `คำนวณ Aggregation ฝั่ง SQL แทนการดึงแสนแถวมาค้างบน Browser`
- **Speaker Notes:** ตารางนี้สรุปสถาปัตยกรรม Hot/Cold Path ที่ใช้จริงในระบบ IoT ระดับ Production ครับ

### Slide 19 — Lab 16: Multi-Consumer Mesh Coexistence
- **Layout:** `diagram` (`node_shape: "rect"`, `direction: "horizontal"`)
- **Title:** `Lab 16: หลายเครื่องมือดูข้อมูลพร้อมกันผ่าน Mesh (:7447)`
- **Boxes:** `COM17 (serial-bridge)`, `Mesh :7447`, `App / probe.ts`, `robotos ui (:4789)`
- **Links:** `0>1:Single UART Owner`, `1>2:Sub`, `1>3:Sub`
- **Caption:** `ใช้ robotos doctor, node list, topic list และ Web Inspector ตรวจบั๊กได้โดยไม่ต้องปิดแอป`
- **Speaker Notes:** จุดเด่นของ ROBOTOS Mesh คือ serial-bridge ถือพอร์ต COM คนเดียว แล้วแบ่งปันข้อมูลให้ทั้งแอปหลักและ Inspector พร้อมกันได้ครับ

### Slide 20 — Lab 17–18: Freshness & Alert Deduplication
- **Layout:** `two_column` (`reveal: "fade"`)
- **Title:** `Labs 17–18: Health Monitor & Alert Deduplication`
- **Left (`Freshness Budget (Lab 17)`):** คำนวณ `Date.now() - lastSeenAt` เพื่อสลับสถานะ `ONLINE` → `STALE` ทันทีเมื่อสายหลุดหรือบอร์ดค้าง
- **Right (`Transition Alerts (Lab 18)`):** State Machine (`OK ↔ ACTIVE`) บันทึกเฉพาะจังหวะเปลี่ยนสถานะ (`ACTIVE` 1 ครั้ง / `RECOVERED` 1 ครั้ง) กัน Alert Flood
- **Speaker Notes:** ระบบที่ดีต้องรู้ตัวเมื่อข้อมูลเก่าเกินไป (Stale) และต้องไม่สแปม Alert ซ้ำทุกวินาที ซึ่งทดสอบไว้แล้วใน alerts.test.mjs ครับ

### Slide 21 — Lab 15 (Capstone): Smart Device Management
- **Layout:** `icon_grid` (`reveal: "zoom"`)
- **Title:** `Lab 15 (Capstone): รวม 4 Planes ในหน้าจอเดียว`
- **Items:**
  1. `Activity` | **Telemetry Plane** | Live IMU, Audio, Battery และ AI Events ผ่าน WebSocket
  2. `SlidersHorizontal` | **Command Plane** | คุม LED, LCD, Audio และ Parameters พร้อม Ack ยืนยัน
  3. `Workflow` | **Automation Plane** | เงื่อนไข AI → Action พร้อม Cooldown
  4. `Database` | **Persistence Plane** | บันทึกประวัติ Telemetry และคำสั่งลง SQLite WAL
- **Speaker Notes:** Lab 15 คือ Capstone ที่รวมทุกบทเรียนตั้งแต่ Lab 01 ถึง 14 มาไว้ใน Operator Console เดียวครับ

### Slide 22 — สรุป 18 Labs: Coding vs Self-Study
- **Layout:** `table`
- **Title:** `แผนที่การฝึกปฏิบัติทั้ง 18 โปรเจกต์ (180 นาที)`
- **Columns:** `กลุ่ม`, `Labs`, `รูปแบบการเรียน`
- **Rows:**
  - `Core Coding Labs` | `01, 02, 04, 07` | `เติมโค้ด TODO(student) ใน main.ts / route.ts / TSX`
  - `AI Coding Labs` | `10, 11` | `แสดงผล 0x2E Motion & Speech AI Live`
  - `Capstone` | `15` | `รวม Full-Stack Console + SQLite`
  - `Self-Study Labs` | `03, 05, 06, 08, 09, 12–14, 16–18` | `รันศึกษา Architecture และ Code Walkthrough`
- **Caption:** `ทุก Lab มีเฉลยสมบูรณ์ที่รันเทียบได้ทันทีในโฟลเดอร์ solutions/`
- **Speaker Notes:** ในเวลา 3 ชั่วโมง เราจะเน้นเขียนโค้ดจริงใน 7 Labs หลัก ส่วนอีก 11 Labs สามารถรันและศึกษาเพิ่มเติมได้ทันทีครับ

### Slide 23 — Quiz: ทบทวนความเข้าใจ
- **Layout:** `poll` (`poll_mode: "quiz"`, `correct: [1]`, `var_prefix: "quiz_fullstack"`)
- **Title:** `Check for Understanding`
- **Question:** `ทำไม Next.js Route Handler ใน Lab 02 จึงอ่าน Snapshot จาก gateway.ts แทนการเปิด Native FFI เชื่อม Mesh เองทุก HTTP Request?`
- **Choices:**
  0. `เพราะ Next.js ไม่รองรับ async/await ใน Route Handler`
  1. `เพื่อลดความหน่วง, ไม่ให้ HMR ทำ Session หลุด, และไม่พลาด Telemetry ระหว่าง Request`
  2. `เพราะ Browser ไม่สามารถรับ JSON จาก Route Handler ได้`
  3. `เพื่อบังคับให้ต้องต่อ Wi-Fi ทุกครั้งที่รีเฟรชหน้าเว็บ`
- **Speaker Notes:** ลองโหวตตอบคำถามนี้เพื่อทบทวนสถาปัตยกรรม Gateway ของ Workshop 2 กันครับ

### Slide 24 — Troubleshooting & Next Steps
- **Layout:** `bullets` (`reveal: "rise"`)
- **Title:** `เช็กลิสต์แก้ปัญหา & ก้าวต่อไป`
- **Bullets:**
  - `always cd` เข้าโฟลเดอร์โปรเจกต์ก่อน แล้วรัน `. ..\..\tools\setup-env.ps1` ในทุก Terminal ใหม่
  - ใช้ `serial-bridge --port COM17 --cmd-topic all` และ `ROBOTOS_LISTEN=tcp/127.0.0.1:7447`
  - เช็กความพร้อมด้วย `pnpm --dir ../.. run doctor` และ `pnpm test`
  - ตรวจสอบเวอร์ชันบอร์ดให้เป็น `robotos-fw/0.4.1-rc1` (Protocol v3) เสมอ
- **Speaker Notes:** ขอให้ทุกท่านสนุกกับการต่อยอด Full-Stack Physical AI บน ROBOTOS ครับ
