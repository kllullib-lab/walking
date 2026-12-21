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
