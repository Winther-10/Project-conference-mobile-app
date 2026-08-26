# BRICC Festival 2026 — Reviewer Portal 📱

แอปพลิเคชัน Mobile สำหรับกรรมการประเมินผลงานวิชาการ  
**ราชภัฏบุรีรัมย์มหกรรมวิชาการและวัฒนธรรมนานาชาติ ครั้งที่ 9 (BRICC Festival 2026)**

---

## ภาพรวมระบบ

- **Frontend**: React Native + Expo (รันบน Android / iOS / Web)
- **Backend**: Supabase (Database + Auth + Edge Functions)
- **ภาษาหลัก**: TypeScript + NativeWind (Tailwind สำหรับ React Native)

---

## ความต้องการเบื้องต้น (Prerequisites)

ติดตั้งสิ่งต่อไปนี้ให้ครบก่อนเริ่ม:

| เครื่องมือ | เวอร์ชันที่แนะนำ | ลิงก์ |
|---|---|---|
| Node.js | >= 18.x | https://nodejs.org |
| npm | >= 9.x (มากับ Node.js) | — |
| Expo CLI | ล่าสุด | ติดตั้งด้านล่าง |
| Expo Go (มือถือ) | ล่าสุด | App Store / Play Store |

ติดตั้ง Expo CLI (ครั้งแรกครั้งเดียว):

```bash
npm install -g expo-cli
```

---

## การติดตั้งและรัน

### 1. Clone หรือรับโฟลเดอร์โปรเจกต์

```
project_mobile/
├── frontend/        ← โค้ดแอป React Native
├── supabase/        ← Edge Functions & Schema
└── README.md
```

### 2. ติดตั้ง Dependencies ของ Frontend

```bash
cd frontend
npm install
```

> ⏳ รอสักครู่ — Node.js จะดาวน์โหลด package ทั้งหมดโดยอัตโนมัติ

### 3. รันแอปพลิเคชัน

```bash
npm start
```

หลังจากรันคำสั่งแล้ว จะมี QR Code ขึ้นมาในหน้าต่าง Terminal

---

## วิธีเปิดแอป

### 📱 บนมือถือ (แนะนำ)

1. ดาวน์โหลด **Expo Go** จาก App Store (iOS) หรือ Play Store (Android)
2. สแกน QR Code ที่ขึ้นใน Terminal
3. แอปจะโหลดและเปิดขึ้นมาบนมือถือทันที

> **หมายเหตุ**: มือถือและคอมพิวเตอร์ต้องอยู่ใน **Wi-Fi วงเดียวกัน**

### 🌐 บน Web Browser

กด **`w`** ใน Terminal เพื่อเปิดในเบราว์เซอร์  
หรือรันคำสั่ง:

```bash
npm run web
```

จากนั้นเปิด http://localhost:8081 ในเบราว์เซอร์

### 💻 บน Android Emulator

```bash
npm run android
```

> ต้องติดตั้ง Android Studio และตั้งค่า Emulator ก่อน

### 🍎 บน iOS Simulator (Mac เท่านั้น)

```bash
npm run ios
```

> ต้องติดตั้ง Xcode บน Mac ก่อน

---

## การตั้งค่า Supabase (Backend)

ระบบนี้เชื่อมต่อกับ **Supabase** ที่ตั้งค่าไว้แล้ว ไม่ต้องทำอะไรเพิ่ม  
ไฟล์เชื่อมต่ออยู่ที่ `frontend/src/lib/supabase.ts`

> ✅ **ไม่ต้องสร้าง `.env` หรือ Config เพิ่มเติม** — URL และ Key ถูกตั้งค่าไว้ในโค้ดแล้ว

---

## โครงสร้างโฟลเดอร์

```
frontend/
├── src/
│   ├── screens/         ← หน้าต่าง ๆ ของแอป (Login, Dashboard, Evaluation ฯลฯ)
│   ├── components/      ← UI Components ที่ใช้ร่วมกัน
│   ├── services/        ← Logic เชื่อมต่อ Supabase (Auth, Evaluation ฯลฯ)
│   ├── contexts/        ← Global State (Auth Context)
│   ├── hooks/           ← Custom React Hooks
│   ├── theme/           ← สี, ระยะห่าง, Font tokens
│   ├── types/           ← TypeScript Types
│   └── lib/             ← Supabase Client
├── assets/              ← รูปภาพ, ไอคอน, Splash Screen
├── App.tsx              ← Entry point หลักของแอป
└── app.json             ← Config ของ Expo

supabase/
├── functions/           ← Edge Functions (Push Notification, Invite ฯลฯ)
└── schema.sql           ← โครงสร้างฐานข้อมูล
```

---

## ฟีเจอร์หลักของแอป

- 🔐 **Login / Activate Account** — ระบบ Auth สำหรับกรรมการ
- 📋 **Phase 1** — ประเมินบทความวิจัยจาก PDF พร้อม Rubric
- 🎙️ **Phase 2** — ให้คะแนน Presentation แบบ Real-time
- 🔔 **Notifications** — แจ้งเตือน Deadline และการมอบหมายงาน
- 📊 **Dashboard** — ภาพรวมงานที่รับผิดชอบ

---

## ปัญหาที่พบบ่อย

### แอปไม่ขึ้นบนมือถือ
- ตรวจสอบว่ามือถือและคอมพิวเตอร์อยู่ใน Wi-Fi เดียวกัน
- ลอง Tunnel mode: กด `s` ใน Terminal แล้วเลือก **Expo Go**

### Error: `npm install` ล้มเหลว
- ตรวจสอบ Node.js version ด้วยคำสั่ง `node -v`
- ต้องเป็น Node.js 18 ขึ้นไป

### แอปค้างที่หน้า Loading
- ลองกด `r` ใน Terminal เพื่อ Reload
- หรือปิดแอปแล้วสแกน QR Code ใหม่

---

## ติดต่อ

หากมีปัญหาในการรันระบบ กรุณาติดต่อเจ้าของโปรเจกต์โดยตรง
