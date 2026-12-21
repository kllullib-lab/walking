-- =====================================================================
-- 001_schema_and_rls.sql
-- 강아지 산책왕 v1.1.2 핵심 테이블 스키마 및 RLS 정책
-- Zero Location Leak 원칙: 위도/경도/이동경로 컬럼 절대 없음
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. 행정동 마스터
CREATE TABLE IF NOT EXISTS public.regions (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '고양시',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. 유저 프로필
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 20),
  region_code TEXT NOT NULL REFERENCES public.regions(code),
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. 산책 파트너 (강아지 / 솜뭉치 인형)
CREATE TABLE IF NOT EXISTS public.partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 20),
  breed TEXT NOT NULL DEFAULT '믹스견',
  league TEXT NOT NULL DEFAULT 'dog' CHECK (league IN ('dog', 'doll')),
  emoji TEXT NOT NULL DEFAULT '🐶',
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partners_user_id ON public.partners(user_id);

-- 4. 산책 기록 (Zero Location Leak: 거리·시간·평균속도만 저장)
CREATE TABLE IF NOT EXISTS public.walks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  partner_id UUID NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  league TEXT NOT NULL CHECK (league IN ('dog', 'doll')),
  region_code TEXT NOT NULL REFERENCES public.regions(code),
  distance_m INTEGER NOT NULL CHECK (distance_m >= 50 AND distance_m <= 50000),
  duration_sec INTEGER NOT NULL CHECK (duration_sec >= 30 AND duration_sec <= 28800),
  avg_speed_kmh NUMERIC(5,2) NOT NULL CHECK (avg_speed_kmh >= 0 AND avg_speed_kmh <= 15.0),
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_walks_region_league_created ON public.walks(region_code, league, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_walks_user_created ON public.walks(user_id, created_at DESC);

-- 5. 주간 명예의 전당 스냅샷
CREATE TABLE IF NOT EXISTS public.weekly_hall_of_fame (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_label TEXT NOT NULL,
  region_code TEXT NOT NULL REFERENCES public.regions(code),
  league TEXT NOT NULL CHECK (league IN ('dog', 'doll')),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  nickname TEXT NOT NULL,
  partner_name TEXT NOT NULL,
  partner_emoji TEXT NOT NULL DEFAULT '🐶',
  total_distance_m INTEGER NOT NULL,
  consecutive_wins INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (week_label, region_code, league)
);

-- RLS 활성화
ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.walks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_hall_of_fame ENABLE ROW LEVEL SECURITY;

-- RLS 정책 (멱등)
DROP POLICY IF EXISTS "regions_public_read" ON public.regions;
CREATE POLICY "regions_public_read" ON public.regions FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "profiles_select_all" ON public.profiles;
CREATE POLICY "profiles_select_all" ON public.profiles FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "partners_select_own" ON public.partners;
CREATE POLICY "partners_select_own" ON public.partners FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "partners_insert_own" ON public.partners;
CREATE POLICY "partners_insert_own" ON public.partners FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "partners_update_own" ON public.partners;
CREATE POLICY "partners_update_own" ON public.partners FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "partners_delete_own" ON public.partners;
CREATE POLICY "partners_delete_own" ON public.partners FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "walks_select_own" ON public.walks;
CREATE POLICY "walks_select_own" ON public.walks FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "walks_insert_own" ON public.walks;
CREATE POLICY "walks_insert_own" ON public.walks FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "walks_delete_own" ON public.walks;
CREATE POLICY "walks_delete_own" ON public.walks FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "hof_public_read" ON public.weekly_hall_of_fame;
CREATE POLICY "hof_public_read" ON public.weekly_hall_of_fame FOR SELECT USING (TRUE);
