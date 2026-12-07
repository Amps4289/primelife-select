# Primelife Select — Website, Interactive Dashboard & AI Automation

ชุดระบบสำหรับเพจ **Primelife Select** (HTML/JS ล้วน + โฮสต์ฟรีบน **GitHub Pages**) เชื่อมต่อการสร้างคอนเทนต์ **Shopee Affiliate** ด้วย AI หลายตัว (Claude / Gemini / ChatGPT) และการติดตามผลบน Dashboard

## โครงสร้างโปรเจกต์
- `index.html` — หน้าเว็บไซต์หลัก (ดึงรายการบทความจาก `data/posts.json`)
- `posts/` — หน้าบทความรีวิวรายสินค้า (สร้างอัตโนมัติจาก `posts/template.html` เพื่อ SEO และแชร์ลง Facebook สวย)
- `dashboard.html` — Interactive Dashboard (วิเคราะห์ไฟล์ CSV Shopee Affiliate ในเครื่อง 100% + คิวคอนเทนต์พร้อมปุ่มก๊อปปี้ + ตัวสร้างลิงก์ Sub-ID)
- `data/products.json` — รายการสินค้าที่จะให้ AI เขียนคอนเทนต์ (`status: "pending"`)
- `data/posts.json` — คลังคอนเทนต์ที่ AI สร้างเสร็จแล้ว (บทความเว็บ, โพสต์ FB, คอมเมนต์แรก, แคปชัน IG, สคริปต์ TikTok, Prompt Google Flow)
- `scripts/generate-content.mjs` — สคริปต์เรียก AI API และสร้างหน้าเว็บ HTML อัตโนมัติ
- `.github/workflows/auto-publish.yml` — GitHub Actions สำหรับรันอัตโนมัติเมื่อเพิ่มสินค้าใหม่

---

## วิธีติดตั้งและใช้งานบน GitHub (ทำครั้งเดียว)

### 1. Push โค้ดขึ้น GitHub และเปิด GitHub Pages
1. สร้าง Repository ใหม่บน GitHub (เช่น `primelife-select`) แล้ว Push โฟลเดอร์นี้ขึ้นไปที่ Branch `main`
2. ไปที่ **Settings → Pages** → เลือก Source เป็น **Deploy from a branch** → Branch `main` / `/ (root)` → กด Save

### 2. ใส่ API Key ใน GitHub Secrets (ปลอดภัย ไม่หลุดหน้าเว็บ)
ไปที่ **Settings → Secrets and variables → Actions → New repository secret** แล้วเพิ่มอย่างน้อย 1 คีย์ที่คุณใช้งาน:
- `GEMINI_API_KEY` (จาก Google AI Studio)
- `ANTHROPIC_API_KEY` (จาก Anthropic Console สำหรับ Claude)
- `OPENAI_API_KEY` (จาก OpenAI Platform สำหรับ ChatGPT)

> หากใส่หลายคีย์ ระบบจะเลือกใช้ตามลำดับ (`Claude → Gemini → OpenAI`) หรือปรับแก้ใน `scripts/generate-content.mjs` ได้ตามต้องการ

### 3. วิธีเพิ่มสินค้าใหม่แบบอัตโนมัติ
1. เปิดไฟล์ `data/products.json` (แก้ผ่านหน้าเว็บ GitHub หรือ VS Code) เพิ่มสินค้าใหม่โดยตั้ง `"status": "pending"`
2. Commit & Push ขึ้น Branch `main`
3. **GitHub Actions** จะทำงานอัตโนมัติ → เรียก AI สร้างคอนเทนต์ครบทุกช่องทาง → สร้างหน้า `posts/<slug>.html` → อัปเดต `data/posts.json` และเว็บไซต์จริงให้อัตโนมัติ

### 4. เชื่อมโพสต์ลง Facebook / Instagram อัตโนมัติ (ทางเลือกเสริม)
ใน **Make.com** (แพลนฟรี) สามารถตั้ง Scenario:
1. **HTTP Make a request** ดึงไฟล์ JSON จาก `https://<username>.github.io/<repo>/data/posts.json`
2. ส่ง `social.facebookPost` ไปยัง **Facebook Pages (Create a Post)**
3. ต่อด้วย **Facebook Pages (Create a Comment)** โดยใช้ `social.facebookFirstComment` เพื่อให้ลิงก์ Shopee ไปอยู่ในคอมเมนต์แรกโดยไม่ลด Reach
