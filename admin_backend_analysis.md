# 🔍 การวิเคราะห์สถาปัตยกรรมระบบหลังบ้าน Admin

> **คำถาม**: ระบบหลังบ้านฝั่ง Admin ดึงข้อมูลแจ้งเตือนและมอบหมายงานโดยใช้ Service Role Key ผ่าน Server API หรือทำงานผ่านฝั่ง Client โดยตรง?

---

## ✅ คำตอบ: ทำงานผ่าน **Client-side โดยตรง** (ไม่มี Service Role Key)

ระบบ Admin ปัจจุบัน **ไม่ได้ใช้ Service Role Key** และ **ไม่ได้ผ่าน Server API** สำหรับการดึงข้อมูลแจ้งเตือนหรือมอบหมายงาน — ทุก operation ทำงานจาก browser โดยตรงผ่าน Supabase JS Client ด้วย Anon Key

---

## 📁 หลักฐานที่ตรวจพบ

### 1. ไฟล์ `.env` — ไม่มี Service Role Key
```
SUPABASE_URL=https://eczfppxlflhqbvcxheeh.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
GMAIL_USER=dachathorn221@gmail.com
GMAIL_APP_PASSWORD=ejaivjfoqdwompir
```
> ❌ ไม่มี `SUPABASE_SERVICE_ROLE_KEY` ใน environment variables เลย

---

### 2. `composables/useSupabase.ts` — ใช้ Anon Key ฝั่ง Client
```typescript
// composables/useSupabase.ts
export const useSupabase = () => {
  if (!_client) {
    const config = useRuntimeConfig();
    _client = createClient(
      config.public.supabaseUrl as string,
      config.public.supabaseAnonKey as string  // ← Anon Key เท่านั้น
    );
  }
  return _client;
};
```
> ⚠️ Key ถูกดึงมาจาก `config.public` ซึ่งหมายความว่า **expose ไปให้ browser** ได้

---

### 3. `nuxt.config.ts` — Key อยู่ใน `runtimeConfig.public`
```typescript
runtimeConfig: {
  gmailUser: process.env.GMAIL_USER || '',
  gmailAppPassword: process.env.GMAIL_APP_PASSWORD || '',
  public: {
    supabaseUrl: process.env.SUPABASE_URL,        // ← public = client-side
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY, // ← public = client-side
  }
}
```
> ใน Nuxt 3 ค่าใน `runtimeConfig.public` จะถูก bundle ไปกับ client-side code

---

### 4. Server API มีแค่ route เดียว — ส่งอีเมลเท่านั้น
```
server/
└── api/
    └── send-email.post.ts   ← มีเพียงไฟล์นี้เท่านั้น
```
> ✅ ใช้ Nodemailer + Gmail Credentials ซึ่งถูกต้องที่ต้องทำ server-side เพราะต้องซ่อน credentials  
> ❌ **ไม่มี** server route สำหรับ notification หรือ task assignment เลย

---

### 5. Pages ดึงข้อมูลตรงจาก Client
ตัวอย่างจาก `papers.vue`, `reviewers.vue`, `phase2/permissions.vue`:
```typescript
// ดึงข้อมูลตรงจาก Supabase — ทำงานใน browser
const { data: assignments } = await supabase
  .from('review_assignments')
  .select('*');
```

---

## 🗺️ ไดอะแกรมสถาปัตยกรรมปัจจุบัน

```
┌─────────────────────────────────────────────────┐
│              Browser (Admin Portal)              │
│                                                 │
│  Vue Component → useSupabase() → Supabase JS    │
│                  (Anon Key)      Client          │
└────────────────────────┬────────────────────────┘
                         │ HTTPS / REST
                         ▼
              ┌──────────────────────┐
              │   Supabase Cloud     │
              │  (RLS Enforcement)   │
              └──────────────────────┘

ข้อยกเว้น: ส่งอีเมล
┌─────────────────┐      ┌──────────────────┐
│ Browser (Admin) │─────▶│ /api/send-email  │──▶ Gmail SMTP
└─────────────────┘      │  (Server-side)   │
                         └──────────────────┘
```

---

## ⚠️ ผลกระทบและข้อควรระวัง

| ประเด็น | รายละเอียด |
|---|---|
| **การรักษาความปลอดภัย** | ขึ้นอยู่กับ **RLS (Row Level Security)** ของ Supabase เป็นหลัก — ถ้า RLS ไม่ครอบคลุม จะมีช่องโหว่ |
| **Anon Key ใน Browser** | ผู้ใช้ทุกคนสามารถดู Anon Key ได้จาก DevTools (แต่ Anon Key ถูกออกแบบมาให้ public ได้) |
| **ไม่มี Service Role** | ไม่สามารถ bypass RLS ได้จากฝั่ง Admin — ถ้าต้องการ action ที่ละเอียดอ่อน ต้องสร้าง Server API เพิ่ม |
| **การ Insert Notification** | ถ้าต้องการ insert notification ข้ามผู้ใช้ (เช่น Admin insert ให้ reviewer) จะต้องใช้ Service Role Key ผ่าน Server API |

---

## 💡 คำแนะนำหากต้องการใช้ Service Role Key

หากต้องการดำเนินการที่ต้องการสิทธิ์สูง (เช่น push notification, insert ข้ามผู้ใช้):

```
1. เพิ่ม SUPABASE_SERVICE_ROLE_KEY ใน .env (ห้าม expose ไป client)
2. สร้าง server route เช่น /server/api/notifications/send.post.ts
3. ใน route ใช้ createClient(url, serviceRoleKey) ฝั่ง server เท่านั้น
4. Client เรียกผ่าน $fetch('/api/notifications/send', { method: 'POST', body: {...} })
```

```typescript
// server/api/notifications/send.post.ts (ตัวอย่าง)
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig();
  const supabaseAdmin = createClient(
    config.supabaseUrl,
    config.supabaseServiceRoleKey  // ← server-only, ไม่ expose ไป client
  );
  // ... insert notifications
});
```

---

*วิเคราะห์เมื่อ: 2026-06-06 | โปรเจกต์: IC-Sci Conference Admin Portal*
