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
-- =====================================================================
-- 002_seed_ilsandong.sql
-- 고양시 일산동구 12개 행정동 + 통합 랭킹 코드 시드 (멱등)
-- =====================================================================

INSERT INTO public.regions (code, name, district, city, is_active) VALUES
  ('4128500000', '일산동구 전체', '일산동구', '고양시', TRUE),
  ('4128559000', '장항2동', '일산동구', '고양시', TRUE),
  ('4128558000', '장항1동', '일산동구', '고양시', TRUE),
  ('4128556000', '정발산동', '일산동구', '고양시', TRUE),
  ('4128555100', '마두1동', '일산동구', '고양시', TRUE),
  ('4128555200', '마두2동', '일산동구', '고양시', TRUE),
  ('4128554100', '백석1동', '일산동구', '고양시', TRUE),
  ('4128554200', '백석2동', '일산동구', '고양시', TRUE),
  ('4128553000', '풍산동', '일산동구', '고양시', TRUE),
  ('4128551000', '식사동', '일산동구', '고양시', TRUE),
  ('4128552100', '중산1동', '일산동구', '고양시', TRUE),
  ('4128552200', '중산2동', '일산동구', '고양시', TRUE),
  ('4128560000', '고봉동', '일산동구', '고양시', TRUE)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  district = EXCLUDED.district,
  is_active = EXCLUDED.is_active;
-- =====================================================================
-- 003_leaderboard_rpcs.sql
-- 주간 리더보드 (일산동구 전체 통합 + 개별 동 지원) & 51위 이하 내 순위 RPC
-- =====================================================================

CREATE OR REPLACE FUNCTION public.get_weekly_leaderboard(
  p_region_code TEXT,
  p_league TEXT DEFAULT 'dog',
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  rank BIGINT,
  user_id UUID,
  nickname TEXT,
  partner_name TEXT,
  partner_emoji TEXT,
  breed TEXT,
  region_code TEXT,
  region_name TEXT,
  league TEXT,
  total_distance_m BIGINT,
  walk_count BIGINT,
  consecutive_wins INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  WITH week_start AS (
    SELECT date_trunc('week', NOW() AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul' AS start_ts
  ),
  agg AS (
    SELECT
      w.user_id,
      SUM(w.distance_m)::BIGINT AS total_distance_m,
      COUNT(w.id)::BIGINT AS walk_count,
      MAX(w.partner_id::TEXT)::UUID AS latest_partner_id
    FROM public.walks w, week_start ws
    WHERE w.created_at >= ws.start_ts
      AND w.league = p_league
      AND (
        p_region_code = '4128500000'
        OR w.region_code = p_region_code
      )
    GROUP BY w.user_id
  )
  SELECT
    DENSE_RANK() OVER (ORDER BY a.total_distance_m DESC)::BIGINT AS rank,
    p.id AS user_id,
    p.nickname,
    COALESCE(pt.name, '산책친구') AS partner_name,
    COALESCE(pt.emoji, CASE WHEN p_league = 'doll' THEN '🧸' ELSE '🐶' END) AS partner_emoji,
    COALESCE(pt.breed, '') AS breed,
    p.region_code,
    COALESCE(r.name, '일산동구') AS region_name,
    p_league AS league,
    a.total_distance_m,
    a.walk_count,
    COALESCE(
      (
        SELECT h.consecutive_wins
        FROM public.weekly_hall_of_fame h
        WHERE h.user_id = p.id AND h.league = p_league
        ORDER BY h.created_at DESC
        LIMIT 1
      ),
      0
    ) AS consecutive_wins
  FROM agg a
  JOIN public.profiles p ON p.id = a.user_id
  LEFT JOIN public.partners pt ON pt.id = a.latest_partner_id
  LEFT JOIN public.regions r ON r.code = p.region_code
  ORDER BY a.total_distance_m DESC
  LIMIT LEAST(GREATEST(p_limit, 1), 100);
$$;

CREATE OR REPLACE FUNCTION public.get_my_weekly_rank(
  p_region_code TEXT,
  p_league TEXT DEFAULT 'dog'
)
RETURNS TABLE (
  rank BIGINT,
  total_distance_m BIGINT,
  walk_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  WITH ranked AS (
    SELECT
      lb.user_id,
      lb.rank,
      lb.total_distance_m,
      lb.walk_count
    FROM public.get_weekly_leaderboard(p_region_code, p_league, 1000) lb
  )
  SELECT r.rank, r.total_distance_m, r.walk_count
  FROM ranked r
  WHERE r.user_id = auth.uid();
$$;
-- =====================================================================
-- 004_account_and_reports.sql
-- 회원탈퇴 완전삭제 RPC & 어뷰징 신고 테이블
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.abuse_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  walk_id UUID REFERENCES public.walks(id) ON DELETE SET NULL,
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 2 AND 300),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.abuse_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "abuse_reports_insert_own" ON public.abuse_reports;
CREATE POLICY "abuse_reports_insert_own" ON public.abuse_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "abuse_reports_admin_select" ON public.abuse_reports;
CREATE POLICY "abuse_reports_admin_select" ON public.abuse_reports
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE)
  );

-- 회원탈퇴 시 본인 데이터 + auth.users 완전 삭제 RPC
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  DELETE FROM public.profiles WHERE id = v_uid;
  DELETE FROM auth.users WHERE id = v_uid;
END;
$$;
-- =====================================================================
-- 005_sponsors_and_regions.sql
-- 로컬 스폰서 배너 & 타 지역 5표 동네 개방 요청 테이블/RPC
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.sponsors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_code TEXT NOT NULL REFERENCES public.regions(code),
  shop_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '애견미용/카페',
  benefit_text TEXT NOT NULL,
  naver_map_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at DATE NOT NULL DEFAULT CURRENT_DATE,
  ends_at DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '30 days')::DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.region_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_name TEXT NOT NULL,
  district_name TEXT NOT NULL DEFAULT '고양시',
  request_count INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'opened')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (district_name, region_name)
);

ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.region_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sponsors_public_read" ON public.sponsors;
CREATE POLICY "sponsors_public_read" ON public.sponsors FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "region_requests_public_read" ON public.region_requests;
CREATE POLICY "region_requests_public_read" ON public.region_requests FOR SELECT USING (TRUE);

-- 타 지역 동네 개방 요청 1표 누적 RPC
CREATE OR REPLACE FUNCTION public.request_region_open(
  p_district_name TEXT,
  p_region_name TEXT
)
RETURNS public.region_requests
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_row public.region_requests;
BEGIN
  INSERT INTO public.region_requests (district_name, region_name, request_count, status)
  VALUES (trim(p_district_name), trim(p_region_name), 1, 'pending')
  ON CONFLICT (district_name, region_name) DO UPDATE
    SET request_count = public.region_requests.request_count + 1,
        updated_at = NOW()
  RETURNING * INTO v_row;
  RETURN v_row;
END;
$$;
-- =====================================================================
-- 006_admin_rpcs.sql
-- v1.1.2 초경량 운영 어드민 대시보드(/admin) 전용 보안 RPC
-- =====================================================================

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.profiles WHERE id = auth.uid()),
    FALSE
  );
$$;

-- 어드민: 어뷰징 신고 상태 처리 + 선택적 이상 산책 기록 삭제
CREATE OR REPLACE FUNCTION public.admin_resolve_report(
  p_report_id UUID,
  p_status TEXT,
  p_delete_walk BOOLEAN DEFAULT FALSE
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_walk_id UUID;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Admin only';
  END IF;

  SELECT walk_id INTO v_walk_id FROM public.abuse_reports WHERE id = p_report_id;
  UPDATE public.abuse_reports SET status = p_status WHERE id = p_report_id;

  IF p_delete_walk AND v_walk_id IS NOT NULL THEN
    DELETE FROM public.walks WHERE id = v_walk_id;
  END IF;
END;
$$;

-- 어드민: 스폰서 활성/비활성 토글
CREATE OR REPLACE FUNCTION public.admin_toggle_sponsor(
  p_sponsor_id UUID,
  p_is_active BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Admin only';
  END IF;
  UPDATE public.sponsors SET is_active = p_is_active WHERE id = p_sponsor_id;
END;
$$;

-- 어드민: 5표 도달 동네 원클릭 개방 처리
CREATE OR REPLACE FUNCTION public.admin_open_requested_region(
  p_request_id UUID,
  p_new_region_code TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_req public.region_requests;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Admin only';
  END IF;

  SELECT * INTO v_req FROM public.region_requests WHERE id = p_request_id;
  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Request not found';
  END IF;

  INSERT INTO public.regions (code, name, district, city, is_active)
  VALUES (p_new_region_code, v_req.region_name, v_req.district_name, '고양시', TRUE)
  ON CONFLICT (code) DO UPDATE SET is_active = TRUE;

  UPDATE public.region_requests SET status = 'opened', updated_at = NOW() WHERE id = p_request_id;
END;
$$;
-- =====================================================================
-- 007_v12_co_partners_and_cosmetics.sql
-- v1.2 증분 마이그레이션 (v1.1.2 100% 하위 호환 · 멱등성 보장)
-- 1) 다견·다인형 동시 산책: walks.co_partner_ids UUID[] (최대 3마리)
-- 2) 아바타 꾸미기 장착 상태: profiles.equipped_frame / trail / hat
-- 3) 파트너별 개별 누적 거리 집계 RPC (주 파트너 + 동반 파트너 합산)
-- 4) 주간 트랙 맵 목표 정보 RPC (Zero Location Leak · 지도 SDK 0건)
-- =====================================================================

-- 1. walks 테이블에 동반 파트너 ID 배열 컬럼 추가 (최대 3마리 제한)
ALTER TABLE public.walks
  ADD COLUMN IF NOT EXISTS co_partner_ids UUID[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'walks_co_partner_ids_max3'
  ) THEN
    ALTER TABLE public.walks
      ADD CONSTRAINT walks_co_partner_ids_max3
      CHECK (cardinality(co_partner_ids) <= 3);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_walks_co_partner_ids
  ON public.walks USING GIN (co_partner_ids);

-- 2. profiles 테이블에 아바타 꾸미기 장착 상태 컬럼 추가
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS equipped_frame TEXT NOT NULL DEFAULT 'auto',
  ADD COLUMN IF NOT EXISTS equipped_trail TEXT NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS equipped_hat TEXT NOT NULL DEFAULT 'none';

-- 3. 파트너별 개별 누적 거리 & 주간 완주 횟수 조회 RPC
--    - 동네 랭킹(get_weekly_leaderboard)은 기존과 동일하게 user_id 계정 단위 1표 공정 집계
--    - 개별 파트너의 누적 거리·오리지널 6단계 계급·도장은 partner_id 또는 co_partner_ids에
--      포함된 모든 산책 기록을 중복 없이 합산 적립
CREATE OR REPLACE FUNCTION public.get_partner_lifetime_stats(
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS TABLE (
  partner_id UUID,
  total_distance_m BIGINT,
  total_walk_count BIGINT,
  weekly_walk_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  WITH week_start AS (
    SELECT date_trunc('week', NOW() AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul' AS start_ts
  )
  SELECT
    pt.id AS partner_id,
    COALESCE(SUM(w.distance_m), 0)::BIGINT AS total_distance_m,
    COUNT(w.id)::BIGINT AS total_walk_count,
    COUNT(w.id) FILTER (WHERE w.created_at >= (SELECT start_ts FROM week_start))::BIGINT AS weekly_walk_count
  FROM public.partners pt
  LEFT JOIN public.walks w
    ON w.user_id = pt.user_id
   AND (w.partner_id = pt.id OR pt.id = ANY(w.co_partner_ids))
  WHERE pt.user_id = p_user_id
  GROUP BY pt.id;
$$;

-- 4. 주간 일러스트 트랙 맵 목표 메타데이터 RPC (실제 지도/좌표 미사용)
CREATE OR REPLACE FUNCTION public.get_weekly_track_goal(
  p_region_code TEXT DEFAULT '4128500000'
)
RETURNS TABLE (
  region_code TEXT,
  course_title TEXT,
  goal_distance_m INTEGER,
  start_label TEXT,
  mid_label TEXT,
  finish_label TEXT
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    p_region_code AS region_code,
    '일산 호수공원 한 바퀴 완주'::TEXT AS course_title,
    20000::INTEGER AS goal_distance_m,
    '출발: 장항2동 (0km)'::TEXT AS start_label,
    '중간: 정발산 공원 (10km)'::TEXT AS mid_label,
    '결승: 노래하는 분수대 (20km)'::TEXT AS finish_label;
$$;

-- =====================================================================
-- 008_v124_social_cheer_and_leaderboard_meta.sql
-- v1.2.4: 이웃 응원 발바닥(walk_cheers, 일 1회 제한) + 주간 리더보드
--         타 유저 꾸미기(equipped_*), 누적 거리(lifetime_distance_m), 응원 수 반환 확장
-- Zero Location Leak: 위도/경도/경로 컬럼 0건 엄수
-- =====================================================================

-- 1. 이웃 응원 발바닥 테이블 (KST 일자별 1인 1회)
CREATE TABLE IF NOT EXISTS public.walk_cheers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cheer_date DATE NOT NULL DEFAULT ((NOW() AT TIME ZONE 'Asia/Seoul')::DATE),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_walk_cheers_not_self CHECK (from_user_id <> to_user_id),
  CONSTRAINT uq_walk_cheers_daily UNIQUE (from_user_id, to_user_id, cheer_date)
);

CREATE INDEX IF NOT EXISTS idx_walk_cheers_to_date
  ON public.walk_cheers (to_user_id, cheer_date DESC);

ALTER TABLE public.walk_cheers ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'walk_cheers' AND policyname = 'walk_cheers_select_all'
  ) THEN
    CREATE POLICY walk_cheers_select_all ON public.walk_cheers
      FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'walk_cheers' AND policyname = 'walk_cheers_insert_own'
  ) THEN
    CREATE POLICY walk_cheers_insert_own ON public.walk_cheers
      FOR INSERT WITH CHECK (auth.uid() = from_user_id AND from_user_id <> to_user_id);
  END IF;
END $$;

-- 2. 이웃 응원 발바닥 1탭 RPC (하루 1회 중복 방지 + 이번 주 누적 응원 수 반환)
CREATE OR REPLACE FUNCTION public.cheer_neighbor(
  p_to_user_id UUID
)
RETURNS TABLE (
  cheer_count BIGINT,
  inserted BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_me UUID := auth.uid();
  v_today DATE := (NOW() AT TIME ZONE 'Asia/Seoul')::DATE;
  v_week_start DATE := date_trunc('week', NOW() AT TIME ZONE 'Asia/Seoul')::DATE;
  v_row_count INTEGER := 0;
  v_total BIGINT := 0;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF v_me = p_to_user_id THEN
    RAISE EXCEPTION 'Cannot cheer yourself';
  END IF;

  INSERT INTO public.walk_cheers (from_user_id, to_user_id, cheer_date)
  VALUES (v_me, p_to_user_id, v_today)
  ON CONFLICT (from_user_id, to_user_id, cheer_date) DO NOTHING;

  GET DIAGNOSTICS v_row_count = ROW_COUNT;

  SELECT COUNT(*)::BIGINT
    INTO v_total
  FROM public.walk_cheers
  WHERE to_user_id = p_to_user_id
    AND cheer_date >= v_week_start;

  RETURN QUERY SELECT v_total, (v_row_count > 0);
END $$;

GRANT EXECUTE ON FUNCTION public.cheer_neighbor(UUID) TO authenticated;

-- 3. 주간 리더보드 RPC 반환 확장 (꾸미기 3종 + 누적 거리 + 주간 응원 수 + 오늘 내가 응원했는지)
DROP FUNCTION IF EXISTS public.get_weekly_leaderboard(TEXT, TEXT, INTEGER);

CREATE OR REPLACE FUNCTION public.get_weekly_leaderboard(
  p_region_code TEXT,
  p_league TEXT DEFAULT 'dog',
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  rank BIGINT,
  user_id UUID,
  nickname TEXT,
  partner_name TEXT,
  partner_emoji TEXT,
  breed TEXT,
  region_code TEXT,
  region_name TEXT,
  league TEXT,
  total_distance_m BIGINT,
  lifetime_distance_m BIGINT,
  walk_count BIGINT,
  consecutive_wins INTEGER,
  equipped_frame TEXT,
  equipped_trail TEXT,
  equipped_hat TEXT,
  cheer_count BIGINT,
  cheered_by_me BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  WITH kst_bounds AS (
    SELECT
      date_trunc('week', NOW() AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul' AS week_start_ts,
      date_trunc('week', NOW() AT TIME ZONE 'Asia/Seoul')::DATE AS week_start_date,
      (NOW() AT TIME ZONE 'Asia/Seoul')::DATE AS today_date
  ),
  agg AS (
    SELECT
      w.user_id,
      SUM(w.distance_m)::BIGINT AS total_distance_m,
      COUNT(w.id)::BIGINT AS walk_count,
      MAX(w.partner_id::TEXT)::UUID AS latest_partner_id
    FROM public.walks w, kst_bounds kb
    WHERE w.created_at >= kb.week_start_ts
      AND w.league = p_league
      AND (
        p_region_code = '4128500000'
        OR w.region_code = p_region_code
      )
    GROUP BY w.user_id
  ),
  lifetime AS (
    SELECT
      w.user_id,
      COALESCE(SUM(w.distance_m), 0)::BIGINT AS lifetime_distance_m
    FROM public.walks w
    WHERE w.user_id IN (SELECT user_id FROM agg)
    GROUP BY w.user_id
  ),
  cheers AS (
    SELECT
      c.to_user_id AS user_id,
      COUNT(*)::BIGINT AS cheer_count,
      BOOL_OR(c.from_user_id = auth.uid() AND c.cheer_date = kb.today_date) AS cheered_by_me
    FROM public.walk_cheers c, kst_bounds kb
    WHERE c.cheer_date >= kb.week_start_date
      AND c.to_user_id IN (SELECT user_id FROM agg)
    GROUP BY c.to_user_id
  )
  SELECT
    DENSE_RANK() OVER (ORDER BY a.total_distance_m DESC)::BIGINT AS rank,
    p.id AS user_id,
    p.nickname,
    COALESCE(pt.name, '산책친구') AS partner_name,
    COALESCE(pt.emoji, CASE WHEN p_league = 'doll' THEN '🧸' ELSE '🐶' END) AS partner_emoji,
    COALESCE(pt.breed, '') AS breed,
    p.region_code,
    COALESCE(r.name, '일산동구') AS region_name,
    p_league AS league,
    a.total_distance_m,
    COALESCE(lt.lifetime_distance_m, a.total_distance_m) AS lifetime_distance_m,
    a.walk_count,
    COALESCE(
      (
        SELECT h.consecutive_wins
        FROM public.weekly_hall_of_fame h
        WHERE h.user_id = p.id AND h.league = p_league
        ORDER BY h.created_at DESC
        LIMIT 1
      ),
      0
    ) AS consecutive_wins,
    COALESCE(p.equipped_frame, 'auto') AS equipped_frame,
    COALESCE(p.equipped_trail, 'none') AS equipped_trail,
    COALESCE(p.equipped_hat, 'none') AS equipped_hat,
    COALESCE(ch.cheer_count, 0)::BIGINT AS cheer_count,
    COALESCE(ch.cheered_by_me, FALSE) AS cheered_by_me
  FROM agg a
  JOIN public.profiles p ON p.id = a.user_id
  LEFT JOIN public.partners pt ON pt.id = a.latest_partner_id
  LEFT JOIN public.regions r ON r.code = p.region_code
  LEFT JOIN lifetime lt ON lt.user_id = a.user_id
  LEFT JOIN cheers ch ON ch.user_id = a.user_id
  ORDER BY a.total_distance_m DESC
  LIMIT LEAST(GREATEST(p_limit, 1), 100);
$$;

GRANT EXECUTE ON FUNCTION public.get_weekly_leaderboard(TEXT, TEXT, INTEGER) TO anon, authenticated;
