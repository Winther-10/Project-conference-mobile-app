-- ============================================================
-- ระบบบริหารจัดการประชุมวิชาการ (Academic Conference Management System)
-- Supabase Database Migration Script
-- นำโค้ด SQL ด้านล่างนี้ไปวางและรันใน Supabase SQL Editor ได้เลยครับ
-- ============================================================

-- 1. ตาราง users: เพิ่ม columns ข้อมูลส่วนตัวและสิทธิ์ผู้ใช้งาน
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'author'
  CHECK (role IN ('author', 'reviewer', 'admin'));

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS title_name TEXT,
  ADD COLUMN IF NOT EXISTS title_en TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS academic_position TEXT,
  ADD COLUMN IF NOT EXISTS province TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

-- 2. ตาราง system_settings (สำหรับเก็บการตั้งค่ากลาง เช่น ชื่องาน, วันที่, รางวัล, Poster, Tracks, รวมเล่ม)
CREATE TABLE IF NOT EXISTS system_settings (
  id SERIAL PRIMARY KEY,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ใส่ค่าเริ่มต้นของ system_settings (ถ้ายังไม่มีข้อมูล)
INSERT INTO system_settings (id, config_json, updated_at)
VALUES (
  1,
  '{
    "conference": {
      "name": "ระบบบริหารจัดการประชุมวิชาการ",
      "nameTh": "ระบบบริหารจัดการประชุมวิชาการ",
      "subtitle": "",
      "year": "2025",
      "academicYear": "2025",
      "venue": "",
      "poster_enabled": false,
      "finalistCount": 20,
      "dates": {
        "submissionOpen": "",
        "submissionClose": "",
        "announcementDate": "",
        "revisionDeadline": "",
        "cameraReadyDeadline": "",
        "posterDeadline": "",
        "posterDate": "",
        "conferenceDate": ""
      }
    },
    "awards_config": {
      "is_enabled": true,
      "display_prizes_public": true,
      "tiers": []
    },
    "reviewer": {
      "defaultDeadlineDays": 14,
      "maxWorkloadPerReviewer": 5
    }
  }'::jsonb,
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- 3. ตาราง awards (รองรับระบบรางวัลและเงินรางวัลแบบ Dynamic Tiers)
CREATE TABLE IF NOT EXISTS awards (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  paper_id TEXT,
  paper_code TEXT,
  article_id TEXT,
  tier_id TEXT,
  award_type TEXT DEFAULT 'champion',
  award_name_th TEXT,
  award_name_en TEXT,
  level TEXT DEFAULT 'good',
  type TEXT DEFAULT 'poster',
  title TEXT,
  title_th TEXT,
  title_en TEXT,
  university TEXT,
  track TEXT,
  authors JSONB,
  abstract TEXT,
  phase2_avg_score NUMERIC(5,2),
  prize_money NUMERIC(10,2) DEFAULT 0,
  prize_description TEXT,
  certificate_url TEXT,
  announced_at TIMESTAMPTZ DEFAULT NOW(),
  committee_comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ปลดล็อก Check Constraint เดิมของ awards.level เพื่อให้รองรับ Tiers ใหม่ที่ Admin กำหนดเองได้
ALTER TABLE awards DROP CONSTRAINT IF EXISTS awards_level_check;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS paper_id TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS paper_code TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS tier_id TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS award_name_th TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS award_name_en TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS title_th TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS title_en TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS phase2_avg_score NUMERIC(5,2);
ALTER TABLE awards ADD COLUMN IF NOT EXISTS prize_money NUMERIC(10,2) DEFAULT 0;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS prize_description TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS certificate_url TEXT;
ALTER TABLE awards ADD COLUMN IF NOT EXISTS announced_at TIMESTAMPTZ DEFAULT NOW();

-- 4. ตาราง papers (เพิ่ม columns รองรับข้อมูลผู้แต่ง, บทคัดย่อ และห้องออนไลน์)
ALTER TABLE papers ADD COLUMN IF NOT EXISTS authors JSONB;
ALTER TABLE papers ADD COLUMN IF NOT EXISTS presenter_name TEXT;
ALTER TABLE papers ADD COLUMN IF NOT EXISTS abstract_th TEXT;
ALTER TABLE papers ADD COLUMN IF NOT EXISTS abstract_en TEXT;
ALTER TABLE papers ADD COLUMN IF NOT EXISTS presentation_mode TEXT DEFAULT 'onsite';
ALTER TABLE papers ADD COLUMN IF NOT EXISTS meeting_link TEXT;
ALTER TABLE papers ADD COLUMN IF NOT EXISTS meeting_passcode TEXT;
ALTER TABLE papers ADD COLUMN IF NOT EXISTS pdf_url TEXT;
ALTER TABLE papers ADD COLUMN IF NOT EXISTS docx_url TEXT;

-- 4.1 ตาราง paper_authors (สำหรับเก็บข้อมูลผู้แต่งร่วมและอาจารย์ที่ปรึกษา)
CREATE TABLE IF NOT EXISTS paper_authors (
  id SERIAL PRIMARY KEY,
  paper_code TEXT NOT NULL,
  member_type TEXT DEFAULT 'author',
  role TEXT,
  prefix TEXT,
  first_name TEXT,
  last_name TEXT,
  institution TEXT,
  email TEXT,
  is_presenting BOOLEAN DEFAULT false,
  display_order INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE paper_authors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read paper_authors" ON paper_authors;
DROP POLICY IF EXISTS "Authors manage own paper_authors" ON paper_authors;
DROP POLICY IF EXISTS "Allow all on paper_authors" ON paper_authors;

CREATE POLICY "Public read paper_authors" ON paper_authors FOR SELECT USING (true);
CREATE POLICY "Allow all on paper_authors" ON paper_authors FOR ALL USING (auth.uid() IS NOT NULL OR public.is_admin());

-- 5. ตาราง schedules (สำหรับตารางการนำเสนอในงาน พร้อมลิงก์ประชุมออนไลน์)
CREATE TABLE IF NOT EXISTS schedules (
  id SERIAL PRIMARY KEY,
  paper_id TEXT,
  room_name TEXT,
  session_chair TEXT,
  committee TEXT,
  track TEXT,
  mode TEXT DEFAULT 'onsite',
  meeting_link TEXT,
  meeting_passcode TEXT,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE schedules ADD COLUMN IF NOT EXISTS track TEXT;
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS mode TEXT DEFAULT 'onsite';
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS meeting_link TEXT;
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS meeting_passcode TEXT;

-- 6. ฟังก์ชันตรวจสอบสิทธิ์ Admin แบบ SECURITY DEFINER (ป้องกัน Infinite Recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE user_id = auth.uid() AND role = 'admin'
  );
$$;

-- 7. Row Level Security (RLS) & Policies ที่ถูกต้องและครอบคลุมทุกบทบาท

-- 7.1 ตาราง USERS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Admins can update any user" ON users;
DROP POLICY IF EXISTS "Users can insert own profile" ON users;
DROP POLICY IF EXISTS "Users can view profiles" ON users;
DROP POLICY IF EXISTS "Users and admins update profile" ON users;
DROP POLICY IF EXISTS "Users and admins insert profile" ON users;
DROP POLICY IF EXISTS "Admins can delete users" ON users;
DROP POLICY IF EXISTS "Allow select on users" ON users;
DROP POLICY IF EXISTS "Allow insert on users" ON users;
DROP POLICY IF EXISTS "Allow update on users" ON users;
DROP POLICY IF EXISTS "Allow delete on users" ON users;

CREATE POLICY "Allow select on users" ON users
  FOR SELECT USING (true);

CREATE POLICY "Allow insert on users" ON users
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_admin() OR auth.uid() IS NOT NULL);

CREATE POLICY "Allow update on users" ON users
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Allow delete on users" ON users
  FOR DELETE USING (public.is_admin());

-- 7.2 ตาราง PAPERS
ALTER TABLE papers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authors manage own papers" ON papers;
DROP POLICY IF EXISTS "Admins read all papers" ON papers;
DROP POLICY IF EXISTS "Admins update any paper" ON papers;
DROP POLICY IF EXISTS "Authors and admins read papers" ON papers;
DROP POLICY IF EXISTS "Allow select papers" ON papers;
DROP POLICY IF EXISTS "Allow insert papers" ON papers;
DROP POLICY IF EXISTS "Allow update papers" ON papers;
DROP POLICY IF EXISTS "Allow delete papers" ON papers;

CREATE POLICY "Allow select papers" ON papers
  FOR SELECT USING (true);

CREATE POLICY "Allow insert papers" ON papers
  FOR INSERT WITH CHECK (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "Allow update papers" ON papers
  FOR UPDATE USING (auth.uid() = author_id OR public.is_admin())
  WITH CHECK (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "Allow delete papers" ON papers
  FOR DELETE USING (auth.uid() = author_id OR public.is_admin());

-- 7.3 ตาราง SYSTEM_SETTINGS
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read system_settings" ON system_settings;
DROP POLICY IF EXISTS "Admins manage system_settings" ON system_settings;

CREATE POLICY "Public read system_settings" ON system_settings
  FOR SELECT USING (true);

CREATE POLICY "Admins manage system_settings" ON system_settings
  FOR ALL USING (public.is_admin());

-- 7.4 ตาราง AWARDS
ALTER TABLE awards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read awards" ON awards;
DROP POLICY IF EXISTS "Admins manage awards" ON awards;

CREATE POLICY "Public read awards" ON awards
  FOR SELECT USING (true);

CREATE POLICY "Admins manage awards" ON awards
  FOR ALL USING (public.is_admin());

-- 7.5 ตาราง SCHEDULES
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read schedules" ON schedules;
DROP POLICY IF EXISTS "Admins manage schedules" ON schedules;

CREATE POLICY "Public read schedules" ON schedules
  FOR SELECT USING (true);

CREATE POLICY "Admins manage schedules" ON schedules
  FOR ALL USING (public.is_admin());

-- 7.6 ตาราง REVIEW_ASSIGNMENTS (ถ้ามี)
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'review_assignments') THEN
    ALTER TABLE review_assignments ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Reviewers read own assignments" ON review_assignments;
    DROP POLICY IF EXISTS "Admins manage assignments" ON review_assignments;
    DROP POLICY IF EXISTS "Reviewers and admins read assignments" ON review_assignments;
    DROP POLICY IF EXISTS "Reviewers and admins update assignments" ON review_assignments;
    DROP POLICY IF EXISTS "Admins insert assignments" ON review_assignments;
    DROP POLICY IF EXISTS "Admins delete assignments" ON review_assignments;
    
    CREATE POLICY "Reviewers and admins read assignments" ON review_assignments
      FOR SELECT USING (reviewer_id = auth.uid() OR public.is_admin());
      
    CREATE POLICY "Reviewers and admins update assignments" ON review_assignments
      FOR UPDATE USING (reviewer_id = auth.uid() OR public.is_admin());
      
    CREATE POLICY "Admins insert assignments" ON review_assignments
      FOR INSERT WITH CHECK (public.is_admin());
      
    CREATE POLICY "Admins delete assignments" ON review_assignments
      FOR DELETE USING (public.is_admin());
  END IF;
END $$;

-- ============================================================
-- 8. ตาราง review_assignments: เพิ่ม columns รองรับเกณฑ์ประเมินแบบยืดหยุ่น (Dynamic Criteria)
-- ============================================================
ALTER TABLE review_assignments ADD COLUMN IF NOT EXISTS scores_phase1 JSONB;
ALTER TABLE review_assignments ADD COLUMN IF NOT EXISTS comments_phase1 JSONB;
ALTER TABLE review_assignments ADD COLUMN IF NOT EXISTS scores_phase2 JSONB;
