## DeepSeek Harness (DSH)

Clone this repository and select the [dsh](./dsh) directory in **Plugins → Add plugin**. Keep the directory in place while the local plugin is installed. The client is prebuilt for DSH 0.3.0-rc.1. The VS Code extension remains separate.

Graph Resources appears below Workspaces in Standard mode and below Explorer in dsh-remote IDE mode. Open Settings for storage, graph visibility and time range. The source label follows the viewed session's workspace.

Remote monitoring uses dsh-remote mirrors under the default `remote-workspaces` directory with an OpenSSH config alias, verified host key and noninteractive authentication. The Linux host needs Python 3 and `/proc`; NVIDIA metrics require `nvidia-smi`. Opening a remote project runs a read-only sampling process over SSH. Connection failures show an unavailable state instead of substituting local readings.

To rebuild from the shared webview sources, run `npm ci --legacy-peer-deps` and `node build.mjs` in `dsh/build`. The optional Edge smoke test (`node check.mjs`) expects a Ryzen host with NVIDIA graphics. Set `TEST_MIRROR` to a trusted mirror directory to include SSH testing.

## คู่มือภาษาไทย

ถ้าใช้ DSH ให้เลือกโฟลเดอร์ `dsh` ใน **Plugins → Add plugin** ได้เลย มีไฟล์พร้อมใช้งานอยู่แล้ว ไม่ต้องบิลด์ก่อนติดตั้ง และอย่าย้ายโฟลเดอร์ระหว่างใช้งาน

กราฟอยู่ใต้ Workspaces ในโหมด Standard หรือใต้ Explorer ในโหมด IDE ลากแถบด้านบนเพื่อปรับความสูง ดับเบิลคลิกเพื่อคืนขนาดเดิม ถ้าเห็น `Unavailable` ให้ตรวจสอบการเชื่อมต่อของ workspace ที่เปิดอยู่ กราฟจะไม่แสดงค่าจากเครื่องนี้แทนเครื่องปลายทาง

ถ้าจะแก้หน้าจอเฉพาะ DSH ให้เริ่มที่ `dsh/build/src/` ส่วนกราฟที่ใช้ร่วมกับ VS Code อยู่ใน `webview-ui/src/` ดู[โครงสร้างและวิธีทดสอบ](docs/ARCHITECTURE.md) ก่อนแก้ส่วนที่ใช้ร่วมกัน

# Graph
- Support for multiple NVIDIA GPUs
- CPU supports both Windows and Ubuntu.

<p align="center">
  <img src="images/1.png" alt="NVIDIA Monitor" />
  <img src="images/5.png" alt="NVIDIA Monitor" />
  <img src="images/2.png" alt="NVIDIA Monitor" />
</p>

# Storage
- Supports Windows and Ubuntu

<p align="center">
  <img src="images/3.png" alt="NVIDIA Monitor" />
</p>

# Setting

<p align="center">
  <img src="images/4.png" alt="NVIDIA Monitor" />
</p>
