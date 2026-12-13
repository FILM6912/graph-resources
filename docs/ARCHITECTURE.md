# โครงสร้าง Graph Resources

## เลือกจุดแก้ไข

- **กราฟทั้งสองแพลตฟอร์ม** ใช้ `webview-ui/src/App.tsx`, `components/` และ `index.css` ร่วมกัน ตรวจทั้งสองหน้าจอเมื่อแก้ส่วนนี้
- **VS Code** เริ่มที่ `extension.js` และโหลดไฟล์จาก `media/dist/` ใช้ `npm run build:webview` ที่รากโครงการเมื่อมี dependencies ของ `webview-ui` แล้ว
- **DSH ฝั่งโฮสต์** เริ่มที่ `dsh/index.js` เก็บตัวอย่าง CPU, RAM, GPU และดิสก์จากเครื่องนี้ หรือใช้ `dsh/remote.js` อ่านข้อมูลจากเครื่องปลายทาง
- **DSH ฝั่งเว็บ** เริ่มที่ `dsh/build/src/entry.jsx` ซึ่งเลือก workspace และวางกราฟในแถบด้านข้าง `feed.js` แยกประวัติตาม workspace ส่วน `plot.js` ปรับกราฟตามขนาดพื้นที่ และ `settings.jsx` กับ `settings.css` ดูแลหน้าตั้งค่า

## บิลด์และทดสอบ DSH

รันจากรากโครงการด้วย Node.js 22 และ npm ถ้ามี dependencies อยู่แล้วให้ข้ามคำสั่ง `npm ci`

```sh
cd dsh/build
npm ci --legacy-peer-deps
node build.mjs
node --test graph.test.mjs
```

`build.mjs` สร้าง `dsh/client.js` โดยแทนที่ hook และหน้าตั้งค่าใน `App.tsx` ตอนบิลด์ แล้วคัดลอกเนื้อหาของ `_accumulateHistory(data)` จาก `extension.js` เข้า `feed.js` ด้วยการจับคู่ข้อความ ถ้าเปลี่ยนชื่อหรือรูปแบบโค้ดตรงนี้ ให้ตรวจว่ากราฟยังสะสมประวัติได้ อย่าแก้ไฟล์ที่บิลด์แล้วโดยตรง

ชุดทดสอบ Node ตรวจการแปลงข้อมูล GPU และรหัสโมดูลที่ไคลเอนต์ลงทะเบียนโดยไม่ต้องใช้ GPU จริง หากมี Edge, CPU Ryzen และ GPU NVIDIA ให้รัน `node check.mjs` ในโฟลเดอร์เดียวกันเพื่อตรวจการวาดกราฟ การปรับขนาด และหน้าตั้งค่า สคริปต์บันทึกภาพไว้เหนือรากโครงการหนึ่งระดับ ไม่ต้องตั้ง `TEST_MIRROR` สำหรับการทดสอบในเครื่อง
