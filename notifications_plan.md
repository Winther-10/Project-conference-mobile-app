# แผนพัฒนาระบบการแจ้งเตือน (Notifications)
## BRICC Festival 2026 — Reviewer Portal

> **บริบท:** ปัจจุบัน `NotificationsScreen.tsx` แสดงข้อมูล hardcode เพียง 3 รายการ
> ตาราง `notifications` ใน Supabase **มีอยู่แล้ว** แต่ยังไม่มี RLS Policy และ service layer ยังไม่มี

> [!CAUTION]
> **⚠️ ด่วน: ตาราง `notifications` มี RLS เปิดอยู่แต่ยังไม่มี Policy!**
> Supabase จะ return `[]` เสมอจนกว่าจะสร้าง Policy — **ต้องทำก่อนทดสอบอะไรทั้งหมด**
> ดูขั้นตอนใน Section 2 ด้านล่าง

---

## คำถามที่ตอบแล้ว (Decisions Locked)

| # | คำถาม | คำตอบ |
|---|---|---|
| 1 | Deadline Warning ใช้อะไร? | **Supabase Edge Function + Cron** |
| 2 | Push Notification ต้องการไหม? | **ต้องการ** — แจ้งแม้ปิดแอป (`expo-notifications`) |
| 3 | Admin สร้าง Payment notification ได้จากไหน? | **Admin Panel ที่มีอยู่แล้ว** |
| 4 | จำกัดการเก็บข้อมูลไหม? | **เก็บ 90 วัน** — ลบอัตโนมัติด้วย DB scheduled job |
| 5 | Notification Preferences เก็บไว้ที่ไหน? | **ตาราง `notification_preferences`** ใหม่ใน Supabase (1 row ต่อ user) |
| 6 | Toggle ใน Settings มีผลกับ Push Notification ด้วยไหม? | **ใช่** — ถ้า `notify_all = false` ระบบจะไม่ส่ง Push ทั้งหมด |

---

## 1. ประเภทการแจ้งเตือนที่ควรมี

อิงจาก workflow จริงของระบบ (Phase 1 → Phase 2 → Payment):

### 🔴 ประเภท `urgent` — งานด่วน / ใกล้หมดเวลา
| ชื่อแจ้งเตือน | Trigger เมื่อ | ตัวอย่างข้อความ | Preference Key |
|---|---|---|---|
| **งานใกล้หมดเวลา (Deadline Warning)** | deadline ของ `review_assignments` เหลือ ≤ 48 ชม. | "บทความ CS-009 เหลือเวลาประเมินอีก 2 วัน" | `notify_all` |
| **งาน Phase 2 เริ่มในไม่ช้า (Presentation Soon)** | `schedules.start_time` ใกล้ถึง ≤ 30 นาที | "การนำเสนอ CS-015 เริ่มใน 30 นาที ห้อง A101" | `notify_all` |

### 🔵 ประเภท `assignment` — มอบหมายงาน
| ชื่อแจ้งเตือน | Trigger เมื่อ | ตัวอย่างข้อความ | Preference Key |
|---|---|---|---|
| **งาน Phase 1 ใหม่ (New Assignment)** | มี row ใหม่ใน `review_assignments` ของ reviewer | "คุณได้รับบทความใหม่ CS-020 สำหรับ Phase 1" | `notify_all` |
| **งาน Phase 2 พร้อมประเมิน (Phase 2 Unlocked)** | `papers.status` เปลี่ยนเป็น `'accepted'` | "บทความ CS-015 ผ่าน Phase 1 พร้อมประเมิน Phase 2 แล้ว" | `notify_all` |

### 🟡 ประเภท `revision` — การแก้ไข
| ชื่อแจ้งเตือน | Trigger เมื่อ | ตัวอย่างข้อความ | Preference Key |
|---|---|---|---|
| **ผู้แต่งส่ง Revision (Revision Submitted)** | `papers.status` เปลี่ยนเป็น `'revision_submitted'` | "ผู้แต่ง CS-015 ส่ง Revision พร้อม Rebuttal Letter แล้ว" | `notify_all` |

### 🟢 ประเภท `success` — สำเร็จ
| ชื่อแจ้งเตือน | Trigger เมื่อ | ตัวอย่างข้อความ | Preference Key |
|---|---|---|---|
| **โอนค่าตอบแทนสำเร็จ (Payment Transfer)** | admin สร้าง notification record ประเภทนี้ | "ค่าตอบแทนรอบเดือนตุลาคมโอนเรียบร้อยแล้ว" | `notify_all` |
| **ยืนยันผลการประเมิน (Evaluation Confirmed)** | หลัง submit Phase 1 สำเร็จ | "ผลการประเมิน CS-009 บันทึกเรียบร้อยแล้ว" | `notify_all` |

### 📢 ประเภท `announcement` — ข่าวสารจากผู้จัดงาน _(ใหม่)_
| ชื่อแจ้งเตือน | Trigger เมื่อ | ตัวอย่างข้อความ | Preference Key |
|---|---|---|---|
| **ข่าวสารจากผู้จัดงาน (Organizer Announcement)** | admin broadcast ข้อความไปยัง reviewer ทุกคน | "ประกาศ: ขยายเวลาส่งผลประเมิน Phase 1 ออกไป 3 วัน" | `notify_announcements` |

---

## 2. โครงสร้างฐานข้อมูล (Supabase) — Schema จริง ✅

### ตาราง `notifications` — มีอยู่แล้ว (ตรวจสอบแล้ว)

| Column | Type | Default | หมายเหตุ |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` | PRIMARY KEY |
| `user_id` | uuid | NULL | FK → `auth.users.id` |
| `type` | text | NULL | `'assignment'` \| `'revision'` \| `'success'` \| `'announcement'` |
| `phase` | text | NULL | `'phase1'` \| `'phase2'` \| `null` |
| `title` | text | NULL | หัวเรื่องแจ้งเตือน |
| `message` | text | NULL | เนื้อหา (ไม่ใช่ `body`) |
| `is_read` | bool | `false` | อ่านแล้วหรือยัง |
| `is_urgent` | bool | `false` | งานด่วน (แยก boolean) |
| `paper_id` | uuid | NULL | FK ไปยัง paper |
| `paper_title` | text | NULL | เก็บชื่อบทความไว้เลย |
| `link` | text | NULL | route name (ไม่ใช่ `deep_link`) |
| `created_at` | timestamptz | `now()` | — |

**Foreign Key:** `user_id → auth.users.id` (ไม่ใช่ `public.users`)
**RLS:** ✅ เปิดแล้ว
**Realtime:** ✅ เปิดแล้ว

> [!CAUTION]
> **ยังไม่มี RLS Policy!** ต้องสร้างก่อน ไม่งั้น query จะ return `[]` เสมอ

---

### ตาราง `notification_preferences` — **[NEW] ต้องสร้างใหม่**

> ใช้เก็บการตั้งค่า เปิด/ปิด การแจ้งเตือน ที่ผู้ใช้ตั้งค่าใน `SettingsScreen → NotificationsTab`

| Column | Type | Default | หมายเหตุ |
|---|---|---|---|
| `user_id` | uuid | — | PRIMARY KEY, FK → `auth.users.id` |
| `notify_all` | bool | `true` | สวิตช์หลัก "เปิดการแจ้งเตือนทั้งหมด" |
| `notify_announcements` | bool | `true` | "ข่าวสารจากผู้จัดงาน" |
| `notify_article_updates` | bool | `false` | "การอัปเดตบทความใหม่" |
| `updated_at` | timestamptz | `now()` | อัปเดตอัตโนมัติ |

**ความสัมพันธ์กับ Toggle ใน SettingsScreen:**

| SwitchRow ใน UI | Column ใน DB |
|---|---|
| เปิดการแจ้งเตือนทั้งหมด | `notify_all` |
| ข่าวสารจากผู้จัดงาน | `notify_announcements` |
| การอัปเดตบทความใหม่ | `notify_article_updates` |

**Logic สำคัญ:**
- ถ้า `notify_all = false` → ระบบถือว่าไม่ส่งทุกอย่าง (ทั้ง in-app และ Push)
- ถ้า `notify_all = true` แต่ `notify_announcements = false` → ไม่ส่งแค่ประเภท `announcement`
- ถ้า `notify_all = true` แต่ `notify_article_updates = false` → ไม่ส่ง notification ที่ `link = 'Phase1Assignments'` หรือ `'Phase2Assignments'`

---

### สิ่งที่ต้องทำใน Supabase Dashboard

**1. สร้างตาราง `notification_preferences`** (SQL Editor):
```sql
CREATE TABLE notification_preferences (
  user_id        uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  notify_all           boolean NOT NULL DEFAULT true,
  notify_announcements boolean NOT NULL DEFAULT true,
  notify_article_updates boolean NOT NULL DEFAULT false,
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_notification_preferences_updated_at
  BEFORE UPDATE ON notification_preferences
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- RLS
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own preferences"
  ON notification_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preferences"
  ON notification_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences"
  ON notification_preferences FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

**2. สร้าง RLS Policy สำหรับตาราง `notifications`** (SQL Editor):

> [!IMPORTANT]
> **Admin ใช้ Anon Key (ไม่มี Service Role)** — ดู `admin_backend_analysis.md`
> Policy INSERT ต้องเปิดให้ authenticated user ทุกคนทำได้ เพราะ admin insert ผ่าน anon key + session JWT
> Policy SELECT ต้องมี admin clause แยก ไม่งั้น admin จะมองไม่เห็น notification ของ reviewer

```sql
-- Policy 1: Reviewer เห็นเฉพาะของตัวเอง, Admin เห็นทั้งหมด
-- ⚠️ admin_user_id ต้องเป็น UUID ของบัญชี admin จริงๆ ใน auth.users
-- ดูได้จาก Supabase Dashboard → Authentication → Users
CREATE POLICY "Users view own, admin views all"
  ON notifications FOR SELECT
  USING (
    auth.uid() = user_id  -- reviewer เห็นของตัวเอง
    OR EXISTS (
      SELECT 1 FROM admin_users WHERE user_id = auth.uid()
    )  -- admin เห็นทั้งหมด (ดู Note ด้านล่าง)
  );

-- ทางเลือกที่ง่ายกว่า ถ้า admin ยังไม่มีตาราง admin_users:
-- เปลี่ยนมาใช้ policy นี้แทน (hardcode admin UUID ชั่วคราว)
-- CREATE POLICY "Users view own, admin views all"
--   ON notifications FOR SELECT
--   USING (
--     auth.uid() = user_id
--     OR auth.uid() = 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'::uuid  -- admin UUID
--   );

-- Policy 2: Authenticated user ทุกคน INSERT ได้ (admin ใช้ anon key)
-- ครอบคลุมทั้ง: admin insert ตรง, DB Trigger (SECURITY DEFINER), Edge Function
CREATE POLICY "Authenticated users can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Policy 3: User อัปเดต is_read ของตัวเองได้
CREATE POLICY "Users can mark own notifications as read"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

> **Note เรื่อง admin_users table:** ถ้าระบบ admin ยังไม่มีตารางนี้ ให้ใช้ทางเลือก hardcode UUID ไปก่อน แล้วค่อยสร้าง `admin_users` table ทีหลัง

**3. สร้าง Index เพื่อ performance:**
```sql
CREATE INDEX IF NOT EXISTS idx_notifications_user_created 
  ON notifications(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_unread 
  ON notifications(user_id, is_read) WHERE is_read = false;
```

**4. Retention Policy — ลบ notification เก่ากว่า 90 วันอัตโนมัติ:**
```sql
CREATE OR REPLACE FUNCTION delete_old_notifications()
RETURNS void AS $$
BEGIN
  DELETE FROM notifications
  WHERE created_at < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;

SELECT cron.schedule(
  'delete-old-notifications',
  '0 2 * * *',
  'SELECT delete_old_notifications()'
);
```

### DB Triggers — สร้างอัตโนมัติเมื่อ event เกิดขึ้น

> [!WARNING]
> **ปัญหา Notification ซ้ำ กับ Admin Panel!**
> Admin ปัจจุบัน INSERT notification เองหลังจากสร้าง `review_assignments`
> ถ้าเพิ่ม Trigger โดยไม่แก้ฝั่ง admin → reviewer จะได้รับ notification **2 ใบ** ต่องานเดียว
> **ต้องเลือกวิธีแก้ก่อนสร้าง Trigger (ดู Section 2.5 ด้านล่าง)**

> [!NOTE]
> **Logic การเช็ค `notification_preferences`:**
> - ถ้า reviewer ยังไม่มี row ใน `notification_preferences` → ถือว่า **เปิดทั้งหมด** (default)
> - ถ้ามี row แล้ว → เช็คตาม flag จริง
> Trigger ต้องรองรับทั้ง 2 กรณีนี้

**Trigger 1: Phase 1 Assignment ใหม่**
```sql
CREATE OR REPLACE FUNCTION notify_new_assignment()
RETURNS TRIGGER AS $$
DECLARE
  v_paper_code TEXT;
  v_paper_title TEXT;
  v_paper_id UUID;
  v_pref RECORD;
  v_has_pref BOOLEAN;
BEGIN
  -- เช็ค preferences (ถ้ายังไม่มี row ถือว่า default = เปิดทั้งหมด)
  SELECT * INTO v_pref FROM notification_preferences WHERE user_id = NEW.reviewer_id;
  v_has_pref := FOUND;

  IF v_has_pref AND v_pref.notify_all = false THEN
    RETURN NEW; -- ผู้ใช้ปิดการแจ้งเตือนทั้งหมด
  END IF;
  IF v_has_pref AND v_pref.notify_article_updates = false THEN
    RETURN NEW; -- ผู้ใช้ปิดการแจ้งเตือนอัปเดตบทความ
  END IF;

  -- ป้องกัน duplicate: ถ้ามี notification ประเภทนี้สำหรับ paper เดียวกันใน 1 ชม. ที่ผ่านมา → ข้าม
  -- (ป้องกันกรณี Admin panel สร้าง notification เองด้วย)
  IF EXISTS (
    SELECT 1 FROM notifications
    WHERE user_id = NEW.reviewer_id
      AND type = 'assignment'
      AND phase = 'phase1'
      AND paper_id = NEW.paper_id
      AND created_at > NOW() - INTERVAL '1 hour'
  ) THEN
    RETURN NEW; -- มีแล้ว ไม่สร้างซ้ำ
  END IF;

  SELECT paper_code, title_th, paper_id
    INTO v_paper_code, v_paper_title, v_paper_id
    FROM papers WHERE paper_id = NEW.paper_id;

  INSERT INTO notifications (user_id, type, phase, title, message, is_urgent, paper_id, paper_title, link)
  VALUES (
    NEW.reviewer_id,
    'assignment',
    'phase1',
    'บทความใหม่รอการประเมิน',
    'คุณได้รับมอบหมายบทความ ' || v_paper_code,
    false,
    v_paper_id,
    v_paper_title,
    'Phase1Assignments'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_new_assignment
  AFTER INSERT ON review_assignments
  FOR EACH ROW EXECUTE FUNCTION notify_new_assignment();
```

**Trigger 2: Phase 2 Unlocked (papers.status → 'accepted')**
```sql
CREATE OR REPLACE FUNCTION notify_phase2_unlocked()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
    INSERT INTO notifications (user_id, type, phase, title, message, is_urgent, paper_id, paper_title, link)
    SELECT
      ra.reviewer_id,
      'assignment',
      'phase2',
      'Phase 2 พร้อมประเมินแล้ว',
      'บทความ ' || NEW.paper_code || ' ผ่าน Phase 1 พร้อมรับการประเมิน Phase 2',
      false,
      NEW.paper_id,
      NEW.title_th,
      'Phase2Assignments'
    FROM review_assignments ra
    -- LEFT JOIN เพื่อรองรับ reviewer ที่ยังไม่มี preferences row (ถือว่าเปิดทั้งหมด)
    LEFT JOIN notification_preferences np ON np.user_id = ra.reviewer_id
    WHERE ra.paper_id = NEW.paper_id
      AND (np.user_id IS NULL OR (np.notify_all = true AND np.notify_article_updates = true))
      -- ป้องกัน duplicate
      AND NOT EXISTS (
        SELECT 1 FROM notifications n2
        WHERE n2.user_id = ra.reviewer_id
          AND n2.type = 'assignment'
          AND n2.phase = 'phase2'
          AND n2.paper_id = NEW.paper_id
          AND n2.created_at > NOW() - INTERVAL '1 hour'
      );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_paper_accepted
  AFTER UPDATE OF status ON papers
  FOR EACH ROW EXECUTE FUNCTION notify_phase2_unlocked();
```

---

## 2.5 การจัดการ Notification ซ้ำกับ Admin Panel

> [!IMPORTANT]
> **ต้องตัดสินใจก่อน A4 (สร้าง Trigger)** — เลือกทางเลือกใดทางเลือกหนึ่ง

### สถานการณ์ปัจจุบัน (ก่อนทำแผน)
```
Admin assign reviewer → INSERT review_assignments
                     → Admin code สร้าง notification เอง (1 ใบ)
```

### หลังสร้าง Trigger (ถ้าไม่แก้ไขอะไร)
```
Admin assign reviewer → INSERT review_assignments
                     → DB Trigger ยิง → notification (ใบที่ 1)
                     → Admin code สร้าง notification เอง → notification (ใบที่ 2) ← ซ้ำ!
```

### ✅ ทางเลือก A — ลบ notification logic ออกจาก Admin (แนะนำ)
ให้ Trigger เป็น single source of truth ทั้งหมด
- **ข้อดี:** ไม่ต้องกังวล duplicate เลย, centralized logic
- **ข้อเสีย:** ต้องแก้ไข admin panel code
- **วิธีทำ:** ลบ code ในฝั่ง admin ที่ INSERT ตรงไปยัง `notifications` table ออก

### ⚡ ทางเลือก B — ใช้ Duplicate Check ใน Trigger (ที่เพิ่มไปแล้วข้างบน)
Trigger เช็คว่ามี notification แบบเดียวกันภายใน 1 ชั่วโมงล่าสุดไหม ถ้ามีก็ข้าม
- **ข้อดี:** ไม่ต้องแตะ admin panel code
- **ข้อเสีย:** ถ้า admin สร้าง notification ก่อน Trigger จะไม่สร้างซ้ำ — แต่ถ้า admin สร้างทีหลัง Trigger ก็ยังซ้ำได้
- **ข้อจำกัด:** Window 1 ชม. อาจเกิด edge case ถ้า admin assign งานเดิมใหม่ภายใน 1 ชม.

> **สรุปคำแนะนำ:** ใช้ **ทางเลือก B** ก่อนเพื่อให้เดินหน้าได้เลย (Trigger มี duplicate check แล้ว) แล้วค่อยทำ **ทางเลือก A** ในภายหลังเพื่อความสะอาด

---

## 3. ไฟล์ที่ต้องสร้าง / แก้ไข

> [!NOTE]
> Column จริงในตาราง: `message` (ไม่ใช่ `body`), `link` (ไม่ใช่ `deep_link`), `is_urgent` (boolean แยก), มี `phase` และ `paper_title` ด้วย

### [NEW] `notificationService.ts`
```
frontend/src/services/notificationService.ts
```
```typescript
export interface Notification {
  id: string;
  user_id: string;
  type: 'assignment' | 'revision' | 'success' | 'announcement';
  phase: 'phase1' | 'phase2' | null;
  title: string;
  message: string;
  is_read: boolean;
  is_urgent: boolean;
  paper_id: string | null;
  paper_title: string | null;
  link: string | null;   // route name เช่น 'Phase1Assignments'
  created_at: string;
}

export interface NotificationPreferences {
  user_id: string;
  notify_all: boolean;
  notify_announcements: boolean;
  notify_article_updates: boolean;
}
```

**Functions ที่ต้องมี:**
- `fetchNotifications(userId)` — ดึง notifications ล่าสุด 50 รายการ (order: `created_at DESC`)
- `markAsRead(notificationId)` — อัปเดต `is_read = true`
- `markAllAsRead(userId)` — อัปเดตทุก row ของ user
- `getUnreadCount(userId)` — นับ `is_read = false` สำหรับ badge
- `listenToNewNotifications(userId, callback)` — Supabase Realtime subscription
- `registerPushToken(userId, token)` — บันทึก Expo Push Token
- **`fetchPreferences(userId)`** — ดึงค่า preferences จาก `notification_preferences` (ใช้ใน `NotificationsTab`)
- **`updatePreferences(userId, prefs)`** — บันทึกค่า toggle กลับ Supabase (upsert)

### [NEW] `notificationHook.ts` (optional แต่แนะนำ)
```
frontend/src/hooks/useNotifications.ts
```
- Custom hook ที่ wrap service + manage state ให้ `NotificationsScreen` และ `DashboardScreen` ใช้ร่วมกันได้

### [MODIFY] `NotificationsScreen.tsx`
- ลบ `notifications` array hardcode ออก
- เพิ่ม `useEffect` ดึงข้อมูลจาก `notificationService.fetchNotifications()`
- เพิ่ม Realtime listener สำหรับ notifications ใหม่
- เพิ่ม `markAsRead` เมื่อกด card (อ้างอิง column `is_read`)
- เพิ่ม Loading skeleton state
- `NotificationCard` ต้องรองรับ column `link` เพื่อ `navigation.navigate(notif.link)`
- Badge dot ใช้ `is_urgent` แทนการเช็ค type
- Tab filter: `all` / `unread` (`is_read=false`) / `urgent` (`is_urgent=true`)

### [MODIFY] `SettingsScreen.tsx` — **NotificationsTab**

> **ปัจจุบัน:** `SwitchRow` แต่ละตัวใช้ `useState(initialValue)` เป็น local state เท่านั้น — ไม่ได้บันทึกไปไหนเลย

**สิ่งที่ต้องเปลี่ยน:**
1. เปลี่ยน `NotificationsTab` จาก stateless component เป็น component ที่โหลด/บันทึก preferences จาก Supabase
2. เพิ่ม `useEffect` โหลด `notification_preferences` เมื่อ tab เปิด
3. เปลี่ยน `SwitchRow` ให้ `onValueChange` เรียก `notificationService.updatePreferences()` ทันที (auto-save ไม่ต้องกด Save)
4. เพิ่ม Logic: ถ้า `notify_all` ถูก toggle เป็น `false` → ซ่อน/ปิด switch ย่อยทั้งหมด (disabled state)

**โครงสร้างใหม่ของ `NotificationsTab`:**

```typescript
const NotificationsTab = ({ onBack }: any) => {
  const { session } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    user_id: session?.user?.id || '',
    notify_all: true,
    notify_announcements: true,
    notify_article_updates: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    notificationService.fetchPreferences(session.user.id)
      .then(p => { if (p) setPrefs(p); })
      .finally(() => setIsLoading(false));
  }, [session?.user?.id]);

  const handleToggle = async (key: keyof NotificationPreferences, value: boolean) => {
    const updated = { ...prefs, [key]: value };
    // ถ้าปิด notify_all → ปิดตัวย่อยด้วย
    if (key === 'notify_all' && !value) {
      updated.notify_announcements = false;
      updated.notify_article_updates = false;
    }
    setPrefs(updated);
    setIsSaving(true);
    try {
      await notificationService.updatePreferences(session!.user!.id, updated);
    } finally {
      setIsSaving(false);
    }
  };

  // ... render SwitchRow โดยส่ง value จาก prefs และ onValueChange={v => handleToggle(key, v)}
};
```

**Mapping SwitchRow → Preference Key:**

| SwitchRow label | key | disabled เมื่อ |
|---|---|---|
| เปิดการแจ้งเตือนทั้งหมด | `notify_all` | — (ไม่ถูก disable) |
| ข่าวสารจากผู้จัดงาน | `notify_announcements` | `notify_all === false` |
| การอัปเดตบทความใหม่ | `notify_article_updates` | `notify_all === false` |

### [MODIFY] `DashboardScreen.tsx`
- Bell icon badge ปัจจุบันเป็น hardcode `<View>` สีแดง
- เปลี่ยนให้ดึง unread count จริงจาก `getUnreadCount()`
- ซ่อน badge เมื่อ unread = 0

### [NEW] Supabase Edge Function: `deadline-warning`
```
supabase/functions/deadline-warning/index.ts
```
- Cron: ทุก 1 ชม. (`0 * * * *`)
- Query `review_assignments` ที่ `deadline ≤ NOW() + 48h` และ `status != 'completed'`
- **เช็ค `notify_all = true` จาก `notification_preferences` ก่อน INSERT**
- INSERT notification `type='assignment'`, `is_urgent=true`, `title='งานใกล้หมดเวลา'`
- ป้องกัน duplicate: เช็คว่ายังไม่มี notification ประเภทนี้ของ assignment นั้นในรอบ 24 ชม.

### [NEW] Expo Push Notification Setup
- ติดตั้ง `expo-notifications`
- เพิ่ม column `push_token` ใน `users` table
- ลงทะเบียน token เมื่อ login สำเร็จ
- Edge Function `send-push` รับ user_id + message แล้วส่งผ่าน Expo Push API
- **Edge Function `send-push` ต้องเช็ค `notification_preferences.notify_all` ก่อนส่ง push**

---

## 4. Flow การแจ้งเตือนแต่ละประเภท (อิง Schema จริง)

```
Phase 1 Assignment ถูกสร้าง
  └─► DB Trigger: notify_new_assignment()
      └─► เช็ค notification_preferences.notify_all + notify_article_updates
          ├─ (ปิด) → ไม่ INSERT, ไม่ Push
          └─ (เปิด) → INSERT: type='assignment', phase='phase1', is_urgent=false
              └─► Realtime → NotificationsScreen badge update
              └─► Edge Function send-push → เช็ค pref → Expo Push API → มือถือ

deadline ≤ 48 ชม. และ status != 'completed'
  └─► Edge Function cron (ทุก 1 ชม.)
      └─► เช็ค notification_preferences.notify_all
          └─► INSERT: type='assignment', phase='phase1', is_urgent=TRUE
              └─► Realtime + Push Notification

papers.status เปลี่ยนเป็น 'accepted'
  └─► DB Trigger: notify_phase2_unlocked()
      └─► เช็ค notification_preferences
          └─► INSERT: type='assignment', phase='phase2', is_urgent=false
              └─► link='Phase2Assignments'

papers.status เปลี่ยนเป็น 'revision_submitted'
  └─► DB Trigger: notify_revision_submitted()
      └─► INSERT: type='revision', phase='phase1', is_urgent=false

submitPhase1() สำเร็จ
  └─► DB Trigger หลัง status='completed'
      └─► INSERT: type='success', phase='phase1'

Admin กด "โอนค่าตอบแทน" ใน Admin Panel
  └─► Admin Panel INSERT: type='success', phase=null
      title='แจ้งโอนค่าตอบแทน', is_urgent=false

Admin broadcast ข่าวสาร
  └─► Admin Panel INSERT ไปยัง reviewer ทุกคน
      └─► เช็ค notification_preferences.notify_announcements
          └─► type='announcement', phase=null
```

---

## 5. UI State ที่ต้องรองรับ

| State | ปัจจุบัน | ต้องเพิ่ม |
|---|---|---|
| Loading | ❌ | ✅ Skeleton cards |
| Empty state | ✅ มีแล้ว | — |
| Unread badge | ✅ (hardcode) | ✅ dynamic count |
| Mark as read | ❌ | ✅ กด card → mark read |
| Mark all as read | ❌ (console.log) | ✅ เรียก `markAllAsRead()` |
| Deep link tap | ❌ | ✅ navigate ตาม `link` |
| Pull to refresh | ❌ | ✅ RefreshControl |
| Realtime update | ❌ | ✅ Supabase subscription |
| **Preferences loading** | ❌ | ✅ Skeleton ใน NotificationsTab |
| **Preferences saving** | ❌ | ✅ auto-save ทันทีเมื่อ toggle |
| **Sub-switch disabled** | ❌ | ✅ disabled เมื่อ notify_all=false |
| **Preferences persist** | ❌ local state | ✅ Supabase `notification_preferences` |

---

## 6. สิ่งที่ต้องเพิ่มใน Supabase (ยังไม่มี)

> [!CAUTION]
> **ต้องทำก่อนเริ่ม code ฝั่ง app เลย:**

**ก่อนรัน SQL ใดๆ — ต้องรู้ก่อน:**
- [ ] ✏️ หา **UUID ของบัญชี admin** จาก Supabase Dashboard → Authentication → Users (ใช้ในขั้นตอน A2)
- [ ] ✏️ ตัดสินใจว่าจะแก้ Duplicate แบบ A หรือ B (ดู Section 2.5)

**Phase A — Supabase:**
- [ ] **A1** — สร้างตาราง `notification_preferences` พร้อม RLS
- [ ] **A2** — สร้าง RLS Policies สำหรับ `notifications` (**ใส่ admin UUID ใน SELECT policy**)
- [ ] **A3** — สร้าง Index 2 ตัว (user+created_at, unread)
- [ ] **A4** — สร้าง DB Trigger `on_new_assignment` (มี duplicate check แล้ว)
- [ ] **A5** — สร้าง DB Trigger `on_paper_accepted` (มี duplicate check แล้ว)
- [ ] **A6** — สร้าง cron job `delete-old-notifications` (retention 90 วัน)

**ถ้าเลือก Duplicate ทางเลือก A (แนะนำทำทีหลัง):**
- [ ] แก้ admin panel — ลบ code ที่ INSERT ตรงไปยัง `notifications` ออก

**Phase B — App:**
- [ ] สร้าง `push_token` column ใน `users` table สำหรับ Expo Push
- [ ] สร้าง Edge Function: `deadline-warning` + ตั้ง cron
- [ ] สร้าง Edge Function: `send-push` สำหรับส่ง Expo Push Notification (เช็ค preferences)

---

## 7. ลำดับการพัฒนา (Priority)

### 🔴 Phase A — Supabase Setup (ทำก่อนแตะ code)
- [ ] **A1** — สร้างตาราง `notification_preferences` + RLS
- [ ] **A2** — สร้าง RLS Policies สำหรับ `notifications` (SELECT / INSERT / UPDATE)
- [ ] **A3** — สร้าง Index 2 ตัว
- [ ] **A4** — สร้าง DB Trigger: `on_new_assignment` (พร้อมเช็ค preferences)
- [ ] **A5** — สร้าง DB Trigger: `on_paper_accepted` (Phase 2 unlocked, พร้อมเช็ค preferences)
- [ ] **A6** — สร้าง cron job `delete-old-notifications`

### 🟡 Phase B — App Layer
- [ ] **B1** — สร้าง `notificationService.ts` (fetch, markRead, markAllRead, listen, **fetchPreferences, updatePreferences**)
- [ ] **B2** — แก้ `NotificationsScreen.tsx` ให้ใช้ service จริง + Realtime
- [ ] **B3** — แก้ `SettingsScreen.tsx → NotificationsTab` ให้โหลด/บันทึก preferences จาก Supabase
- [ ] **B4** — แก้ `DashboardScreen.tsx` badge ให้เป็น dynamic

### 🟢 Phase C — Push Notification
- [ ] **C1** — เพิ่ม `push_token` column ใน `users` table
- [ ] **C2** — ติดตั้ง `expo-notifications` + ลงทะเบียน token เมื่อ login
- [ ] **C3** — สร้าง Edge Function `send-push` (Expo Push API + เช็ค `notify_all`)
- [ ] **C4** — สร้าง Edge Function `deadline-warning` cron (ทุก 1 ชม.)
- [ ] **C5** — เชื่อม DB Triggers ให้เรียก `send-push` ด้วย

---

## 8. ไฟล์ที่เกี่ยวข้อง (Reference)

- [NotificationsScreen.tsx](file:///d:/about_project/project_mobile/frontend/src/screens/NotificationsScreen.tsx)
- [SettingsScreen.tsx](file:///d:/about_project/project_mobile/frontend/src/screens/SettingsScreen.tsx) — `NotificationsTab` และ `SwitchRow`
- [DashboardScreen.tsx](file:///d:/about_project/project_mobile/frontend/src/screens/DashboardScreen.tsx)
- [evaluatorService.ts](file:///d:/about_project/project_mobile/frontend/src/services/evaluatorService.ts)
- [Phase1AssignmentsScreen.tsx](file:///d:/about_project/project_mobile/frontend/src/screens/Phase1AssignmentsScreen.tsx)
- [AuthContext.tsx](file:///d:/about_project/project_mobile/frontend/src/contexts/AuthContext.tsx)
