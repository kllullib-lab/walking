import type { WalkRecord } from '../types/database';

/**
 * 2027년 신년 첫 주 '새해 첫 산책 챌린지' (0원 디지털 보상)
 * - 기간: 2027-01-01 00:00:00.000 KST ~ 2027-01-07 23:59:59.999 KST
 * - 티저: 2026-12-26 00:00:00.000 KST ~ 2026-12-31 23:59:59.999 KST
 * - DB 스키마 변경 0건, 클라이언트 KST 결정론적 판정
 */
export const NEWYEAR_2027_TEASER_START_UTC_MS = Date.UTC(2026, 11, 25, 15, 0, 0, 0); // 2026-12-26 00:00 KST
export const NEWYEAR_2027_START_UTC_MS = Date.UTC(2026, 11, 31, 15, 0, 0, 0); // 2027-01-01 00:00 KST
export const NEWYEAR_2027_END_UTC_MS = Date.UTC(2027, 0, 7, 14, 59, 59, 999); // 2027-01-07 23:59:59.999 KST

export const NEWYEAR_2027_FRAME_ID = 'frame_newyear_2027';
export const NEWYEAR_2027_TITLE = '2027 새해 첫 발자국';
export const NEWYEAR_2027_EVENT_CODE = 'ny2027';
export const NEWYEAR_2027_MIN_WALK_M = 50;

export type NewYearChallengePhase = 'before' | 'teaser' | 'active' | 'ended';

export interface NewYearChallengeState {
  phase: NewYearChallengePhase;
  isActive: boolean;
  isTeaser: boolean;
  daysUntilStart: number;
  daysRemaining: number;
  completedWalkCount: number;
  rewardUnlocked: boolean;
  frameId: string;
  title: string;
  periodLabel: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** 2027-01-01 00:00 ~ 2027-01-07 23:59:59.999 KST 구간 여부 판정 */
export function isNewYearChallengeActive(now: Date = new Date()): boolean {
  const ms = now.getTime();
  if (Number.isNaN(ms)) return false;
  return ms >= NEWYEAR_2027_START_UTC_MS && ms <= NEWYEAR_2027_END_UTC_MS;
}

/** 2026-12-26 00:00 ~ 2026-12-31 23:59:59.999 KST 사전 예고 구간 여부 판정 */
export function isNewYearTeaserActive(now: Date = new Date()): boolean {
  const ms = now.getTime();
  if (Number.isNaN(ms)) return false;
  return ms >= NEWYEAR_2027_TEASER_START_UTC_MS && ms < NEWYEAR_2027_START_UTC_MS;
}

/** 신년 주간 내 유효 산책(50m 이상) 횟수 계산 */
export function countNewYearChallengeWalks(
  walks: Pick<WalkRecord, 'distance_m' | 'ended_at'>[]
): number {
  return walks.reduce((count, w) => {
    const dt = new Date(w.ended_at);
    if (Number.isNaN(dt.getTime())) return count;
    if (Math.max(0, Number(w.distance_m) || 0) < NEWYEAR_2027_MIN_WALK_M) return count;
    return isNewYearChallengeActive(dt) ? count + 1 : count;
  }, 0);
}

/** 신년 주간 1회 이상 산책 완료 여부 */
export function hasCompletedNewYearWalk(
  walks: Pick<WalkRecord, 'distance_m' | 'ended_at'>[]
): boolean {
  return countNewYearChallengeWalks(walks) >= 1;
}

/** 신년 챌린지 통합 상태 계산 */
export function getNewYearChallengeState(
  walks: Pick<WalkRecord, 'distance_m' | 'ended_at'>[],
  now: Date = new Date()
): NewYearChallengeState {
  const ms = now.getTime();
  const completedWalkCount = countNewYearChallengeWalks(walks);
  const rewardUnlocked = completedWalkCount >= 1;

  let phase: NewYearChallengePhase = 'before';
  if (ms > NEWYEAR_2027_END_UTC_MS) {
    phase = 'ended';
  } else if (ms >= NEWYEAR_2027_START_UTC_MS) {
    phase = 'active';
  } else if (ms >= NEWYEAR_2027_TEASER_START_UTC_MS) {
    phase = 'teaser';
  }

  const daysUntilStart =
    phase === 'teaser' || phase === 'before'
      ? Math.max(1, Math.ceil((NEWYEAR_2027_START_UTC_MS - ms) / DAY_MS))
      : 0;

  const daysRemaining =
    phase === 'active'
      ? Math.max(1, Math.ceil((NEWYEAR_2027_END_UTC_MS - ms) / DAY_MS))
      : 0;

  return {
    phase,
    isActive: phase === 'active',
    isTeaser: phase === 'teaser',
    daysUntilStart,
    daysRemaining,
    completedWalkCount,
    rewardUnlocked,
    frameId: NEWYEAR_2027_FRAME_ID,
    title: NEWYEAR_2027_TITLE,
    periodLabel: '2027.01.01 ~ 01.07',
  };
}
