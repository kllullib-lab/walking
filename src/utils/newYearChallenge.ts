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

export interface NewYearCountdown {
  isStarted: boolean;
  totalRemainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  badgeText: string;
}

const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/** 2027-01-01 00:00:00 KST 기준 남은 일·시·분 카운트다운 계산 (v1.3.5 · WK-74B) */
export function getNewYearCountdown(now: Date = new Date()): NewYearCountdown {
  const ms = now.getTime();
  if (Number.isNaN(ms) || ms >= NEWYEAR_2027_START_UTC_MS) {
    return {
      isStarted: !Number.isNaN(ms) && ms >= NEWYEAR_2027_START_UTC_MS,
      totalRemainingMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      badgeText: '🎉 2027 신년 오픈!',
    };
  }
  const diff = NEWYEAR_2027_START_UTC_MS - ms;
  const days = Math.floor(diff / DAY_MS);
  const hours = Math.floor((diff % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((diff % HOUR_MS) / MINUTE_MS);
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const badgeText =
    days >= 1
      ? `D-${days} · ${hh}시간 ${mm}분 남음`
      : `오늘 자정 오픈 · ${hh}시간 ${mm}분 남음`;
  return {
    isStarted: false,
    totalRemainingMs: diff,
    days,
    hours,
    minutes,
    badgeText,
  };
}
