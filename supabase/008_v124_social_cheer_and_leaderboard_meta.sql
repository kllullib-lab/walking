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
