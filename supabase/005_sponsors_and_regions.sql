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
