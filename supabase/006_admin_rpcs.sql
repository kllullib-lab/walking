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
