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
