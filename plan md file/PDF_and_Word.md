# แผนการพัฒนา: ระบบดูและดาวน์โหลดไฟล์ PDF / Word (v3)
### ไฟล์เป้าหมาย: `EvaluationPhase1Screen.tsx`

*อัปเดตล่าสุด: 2026-06-22 — v3: วิเคราะห์ใหม่ครั้งที่ 2 หลังยืนยันว่า v2 ยังแก้ปัญหาไม่ได้*

---

## 1. สรุปปัญหาที่ยังคงอยู่ (ยืนยัน 2026-06-22)

| # | ปัญหา | สถานะ v2 |
|---|-------|----------|
| 1 | DOCX ยังดาวน์โหลดอัตโนมัติหลังกดปุ่มดู | ❌ ยังมีอยู่ |
| 2 | ไม่มีตัวเลือกสลับรูปแบบการดูให้เลือกล่วงหน้า | ❌ ยังไม่ถูกต้อง |

---

## 2. Root Cause Analysis เชิงลึก (v3)

### 🔴 ปัญหา 1: DOCX Auto-Download — Bug วิกฤตใน WebView

พบ bug ที่แน่ชัดในโค้ดปัจจุบัน บรรทัด 477:

```typescript
// ❌ BUG: อนุญาตให้ WebView โหลด raw file URL ตรงๆ
onShouldStartLoadWithRequest={(request) => {
  if (request.url.startsWith('https://docs.google.com')) return true;
  if (request.url.startsWith('https://view.officeapps.live.com')) return true;
  if (request.url.startsWith(pdfUrl)) return true;  // ← ตัวการ!
  return false;
}}
```

**กระบวนการที่ทำให้เกิด auto-download บน Mobile (WebView):**
1. WebView โหลด Google Docs Viewer URL
2. Google's server พยายามดึงไฟล์ DOCX จาก Supabase URL
3. Supabase URL ส่งกลับ `Content-Disposition: attachment` หรือ Google ไม่สามารถ access ได้
4. Google Docs Viewer redirect browser ไปยัง raw Supabase URL (`pdfUrl`)
5. `onShouldStartLoadWithRequest` เจอ URL ที่ starts with `pdfUrl` → **return true** → อนุญาตให้โหลด
6. WebView โหลด `.docx` URL ตรงๆ → Android/iOS เห็นเป็นไฟล์ → **Download อัตโนมัติ** ❌

**กระบวนการที่ทำให้เกิด auto-download บน Web (iframe):**
- iframe ของ Google Docs / Office Online พยายามดึง DOCX
- ถ้า Supabase URL ตอบกลับด้วย `Content-Disposition: attachment` หรือ CORS block
- Viewer service redirect chain ไปยัง raw file URL → browser เห็นเป็น attachment → **download dialog เปิดขึ้น** ❌

---

### 🟡 ปัญหา 2: Switcher แสดงผิดเวลา

โค้ด v2 วาง Switcher (Google Docs / Office Online) **ภายใน Viewer Section** ซึ่งแสดงเฉพาะหลังจากที่ `hasRequestedView = true` แล้วเท่านั้น

```
[สถานะปัจจุบัน]
กด "เปิดดูเอกสาร" → hasRequestedView=true → Viewer โหลดด้วย Google Docs → Switcher โชว์
```

แต่สิ่งที่ถูกต้องควรเป็น:
```
[สถานะที่ควรเป็น]  
Placeholder แสดง → ผู้ใช้เลือก Viewer ก่อน → กดปุ่ม → Viewer โหลดด้วย mode ที่เลือก
```

---

## 3. เหตุผลที่ embedded viewer ไม่เสถียรสำหรับ DOCX

**ข้อจำกัดทางเทคนิค:**

| วิธี | ปัญหา |
|------|-------|
| `iframe` + Google Docs | CORS, Content-Disposition: attachment จาก Supabase |
| `iframe` + Office Online | CORS, ต้องการ file เข้าถึงได้ public บน internet |
| `WebView` + Google Docs | Redirect chain ไปยัง raw file → download |
| `WebView` + Office Online | เหมือนกัน + Office Online รองรับ DOCX embedded ยากกว่า |

**ทำไม PDF ไม่มีปัญหา?**
- PDF เปิดได้ตรงๆ ใน iframe/WebView โดยไม่ต้องผ่าน third-party viewer
- Browser และ WebView มี built-in PDF renderer ในตัว
- ไม่เกิด redirect chain ไปยัง external service

---

## 4. แนวทางแก้ไขที่ถูกต้อง (v3)

### แนวคิดหลัก: แยก PDF และ DOCX ออกจากกัน

```
PDF → ยังคงใช้ Embedded Viewer (ทำงานได้ดี)
DOCX → เปลี่ยนไปใช้ External Viewer (เปิด tab ใหม่ / external browser)
```

**เหตุผล:** Embedded viewer สำหรับ DOCX ไม่เสถียรในทุก platform เพราะต้องผ่าน third-party service (Google/Microsoft) ที่ต้องการ public URL โดยไม่มี auth restriction — ซึ่ง Supabase URL ไม่รองรับ

---

### การเปลี่ยนแปลง Placeholder สำหรับ DOCX

**แทนที่จะมีปุ่มเดียว "เปิดดูเอกสาร"** ให้แสดง 3 ตัวเลือกบน placeholder:

```
┌─────────────────────────────────────────┐
│  📄 ไฟล์ Word Document                  │
│  เลือกวิธีการดูเอกสาร:                  │
│                                         │
│  [📄 Google Docs]  [📝 Office Online]   │
│  เปิดใน browser   เปิดใน browser        │
│                                         │
│  [⬇️ ดาวน์โหลด]                         │
└─────────────────────────────────────────┘
```

**วิธีการเปิด DOCX (External — ไม่ embed):**
```typescript
// เปิดใน browser/external app — ไม่ trigger download
const openDocxExternal = async (mode: 'google' | 'office') => {
  const url = resolvedFileUrl; // full Supabase URL
  
  if (mode === 'google') {
    await Linking.openURL(
      `https://docs.google.com/viewer?url=${encodeURIComponent(url)}`
    );
  } else {
    await Linking.openURL(
      `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`
      // ใช้ /op/view.aspx แทน /op/embed.aspx เพื่อเปิด full-page (ไม่ใช่ embed)
    );
  }
};
```

**ทำไม External ดีกว่า Embedded สำหรับ DOCX:**
- ไม่มี `onShouldStartLoadWithRequest` → ไม่มี redirect chain ที่เสี่ยง
- Browser/app ที่รองรับ DOCX จะจัดการให้เอง
- ไม่มี iframe/WebView permission ที่จำกัด
- ผู้ใช้เห็น URL bar → ไม่รู้สึกว่า "หายไปไหน"

---

### การเปลี่ยนแปลง WebView `onShouldStartLoadWithRequest`

**ลบ `pdfUrl` exception ออก** เพื่อป้องกัน WebView โหลด raw file:

```typescript
// ✅ v3 — ไม่อนุญาต raw file URL เด็ดขาด
onShouldStartLoadWithRequest={(request) => {
  if (request.url.startsWith('https://docs.google.com')) return true;
  if (request.url.startsWith('https://view.officeapps.live.com')) return true;
  return false;  // ❌ block ทุก URL อื่น รวมถึง pdfUrl ดิบ
}}
```

> **หมายเหตุ:** บรรทัดนี้ใช้เฉพาะกับ PDF ใน WebView (native app) เพราะ DOCX จะเปลี่ยนไปใช้ External แล้ว

---

## 5. สรุปการเปลี่ยนแปลงที่ต้องทำ

### A. State ที่ต้องเพิ่ม / แก้ไข

```typescript
// เพิ่มใหม่: URL ที่ resolve แล้ว (สำหรับส่งให้ external viewer)
const [resolvedFileUrl, setResolvedFileUrl] = useState<string | null>(null);
const [isResolvingUrl, setIsResolvingUrl] = useState(false);
```

---

### B. ฟังก์ชันใหม่: `resolveFileUrl()`

แยกการ resolve URL ออกจาก loadViewerUrl เพื่อให้ placeholder สามารถเรียกได้ก่อน:

```typescript
const resolveFileUrl = async (): Promise<string> => {
  if (resolvedFileUrl) return resolvedFileUrl; // cache
  const url = pdfUrl.startsWith('http')
    ? pdfUrl
    : await evaluatorService.getPaperSignedUrl(pdfUrl);
  setResolvedFileUrl(url);
  return url;
};
```

---

### C. ฟังก์ชันใหม่: `openDocxExternal()`

```typescript
const openDocxExternal = async (mode: 'google' | 'office') => {
  try {
    setIsResolvingUrl(true);
    const url = await resolveFileUrl();
    
    const viewerUrl = mode === 'google'
      ? `https://docs.google.com/viewer?url=${encodeURIComponent(url)}`
      : `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`;
    
    await Linking.openURL(viewerUrl);
  } catch (e) {
    Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเปิดเอกสารได้');
  } finally {
    setIsResolvingUrl(false);
  }
};
```

---

### D. UI Placeholder สำหรับ DOCX (ใหม่ทั้งหมด)

```tsx
{/* DOCX Placeholder — แสดง 3 ตัวเลือก */}
{getFileType(pdfUrl) === 'docx' && (
  <View className="rounded-[32px] bg-slate-50 border-2 border-dashed border-slate-200 p-8 items-center">
    <View className="w-16 h-16 rounded-2xl bg-blue-100 items-center justify-center mb-4">
      <FileText size={32} color="#2563EB" />
    </View>
    <T.Body color="#64748B" className="text-center mb-2">ไฟล์ Word Document</T.Body>
    <T.Body color="#94A3B8" className="text-center text-xs mb-6">เลือกวิธีการเปิดดูเอกสาร</T.Body>

    {/* ตัวเลือก Viewer */}
    <View className="flex-row gap-3 w-full mb-4">
      <TouchableOpacity
        onPress={() => openDocxExternal('google')}
        className="flex-1 py-4 rounded-2xl bg-white border border-slate-200 items-center gap-2"
        disabled={isResolvingUrl}
      >
        <FileText size={20} color={Colors.accent} />
        <T.Label color={Colors.accent}>Google Docs</T.Label>
        <T.Body color="#94A3B8" className="text-[10px]">เปิด browser</T.Body>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => openDocxExternal('office')}
        className="flex-1 py-4 rounded-2xl bg-white border border-slate-200 items-center gap-2"
        disabled={isResolvingUrl}
      >
        <BookOpen size={20} color="#2563EB" />
        <T.Label color="#2563EB">Office Online</T.Label>
        <T.Body color="#94A3B8" className="text-[10px]">เปิด browser</T.Body>
      </TouchableOpacity>
    </View>

    {/* ปุ่มดาวน์โหลด */}
    <TouchableOpacity
      onPress={handleDownload}
      className="w-full py-3 rounded-2xl border border-slate-200 bg-white flex-row items-center justify-center gap-2"
    >
      <Download size={16} color="#64748B" />
      <T.Label color="#64748B">ดาวน์โหลด</T.Label>
    </TouchableOpacity>
  </View>
)}
```

---

### E. แก้ `onShouldStartLoadWithRequest` (ลบ pdfUrl exception)

```typescript
// ใช้สำหรับ PDF ใน WebView เท่านั้น
onShouldStartLoadWithRequest={(request) => {
  if (request.url.startsWith('https://docs.google.com')) return true;
  if (request.url.startsWith('https://view.officeapps.live.com')) return true;
  return false; // block raw file URL
}}
```

---

### F. ลบ `viewerMode` state และ Switcher ที่อยู่ใน Viewer Section

เนื่องจาก DOCX เปลี่ยนไปใช้ External แล้ว จึงไม่ต้องการ embedded switcher อีกต่อไป

---

## 6. ไฟล์ที่ต้องแก้ไข

| ไฟล์ | สิ่งที่ต้องทำ | ระดับ |
|------|-------------|-------|
| `EvaluationPhase1Screen.tsx` | เพิ่ม state + ฟังก์ชัน + แก้ Placeholder DOCX + แก้ WebView | 🔴 สูง |
| `evaluatorService.ts` | ไม่ต้องแก้ไข | — |

---

## 7. พฤติกรรมที่คาดหวังหลังแก้ไข

| ไฟล์ | แพลตฟอร์ม | พฤติกรรม |
|------|-----------|----------|
| PDF | Web | embed ใน iframe ตรงๆ ✅ |
| PDF | Mobile | WebView หรือ Google Docs ✅ |
| DOCX | Web | เปิด tab ใหม่ใน browser ✅ |
| DOCX | Mobile | เปิดใน browser / app ✅ |
| Download | ทุก | กด manual เท่านั้น ✅ |

---

## 8. Checklist การทดสอบ v3

- [ ] เปิดหน้า — ไม่มี auto-download เกิดขึ้น
- [ ] ไฟล์ **PDF** → Placeholder แสดงปุ่มเดียว "เปิดดูเอกสาร" → กดแล้ว embed ใน iframe/WebView
- [ ] ไฟล์ **DOCX** → Placeholder แสดง 3 ตัวเลือก (Google Docs, Office Online, ดาวน์โหลด)
- [ ] กด "Google Docs" → เปิด browser/tab ใหม่ แสดง Google Docs Viewer
- [ ] กด "Office Online" → เปิด browser/tab ใหม่ แสดง Office Online
- [ ] กด "ดาวน์โหลด" → ไฟล์ถูกดาวน์โหลดตามที่ผู้ใช้ต้องการ (manual เท่านั้น)
- [ ] ปุ่มดาวน์โหลดในหัวการ์ด → ยังทำงานปกติ

---

*v1: 2026-06-21 — วางแผนเริ่มต้น*  
*v2: 2026-06-22 — เพิ่ม Viewer Mode Switcher, เปลี่ยน default เป็น Google Docs*  
*v3: 2026-06-22 — วิเคราะห์ใหม่: ค้นพบ WebView bug + เปลี่ยน DOCX เป็น External Viewer*
