-- WalkKing v1.3.4: Lightweight 1st-touch referral_source attribution (zero PII, zero location data)
-- Safe to run multiple times (idempotent)

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referral_source TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_referral_source_format_chk'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_referral_source_format_chk
      CHECK (
        referral_source IS NULL
        OR referral_source ~ '^[a-zA-Z0-9_-]{1,32}$'
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_referral_source
  ON public.profiles (referral_source)
  WHERE referral_source IS NOT NULL;

COMMENT ON COLUMN public.profiles.referral_source IS
  'First-touch sanitized ?ref= campaign tag (alphanumeric/_/-, max 32 chars). Never overwritten after initial signup.';

-- =============================================================================
-- [운영자용 1클릭 채널별 가입자 집계 SQL] (Supabase SQL Editor에 복사 실행)
-- SELECT
--   COALESCE(referral_source, 'direct') AS channel,
--   COUNT(*) AS signups,
--   ROUND(COUNT(*) * 100.0 / NULLIF(SUM(COUNT(*)) OVER (), 0), 1) AS share_pct
-- FROM public.profiles
-- GROUP BY 1
-- ORDER BY signups DESC;
-- =============================================================================
