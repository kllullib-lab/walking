import { WalkRecord } from '../types/database';

export interface StampDaySlot {
  dayIndex: number; // 0 (월) .. 6 (일)
  label: string;
  done: boolean;
  walkCount: number;
  distanceM: number;
}

export interface WeeklyStampBoard {
  days: StampDaySlot[];
  completedDays: number;
  targetDays: number;
  cloverRewardUnlocked: boolean;
  remainingForReward: number;
}

const DAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'] as const;

function toKstDateParts(date: Date): { year: number; month: number; day: number; monBasedDay: number } {
  const kstMs = date.getTime() + 9 * 60 * 60 * 1000;
  const kst = new Date(kstMs);
  const jsDay = kst.getUTCDay(); // 0=Sun..6=Sat
  const monBasedDay = jsDay === 0 ? 6 : jsDay - 1;
  return {
    year: kst.getUTCFullYear(),
    month: kst.getUTCMonth() + 1,
    day: kst.getUTCDate(),
    monBasedDay,
  };
}

function getKstMondayStartMs(now: Date): number {
  const { monBasedDay } = toKstDateParts(now);
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kst = new Date(kstMs);
  const startOfDayKstUtc = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 60 * 60 * 1000;
  return startOfDayKstUtc - monBasedDay * 24 * 60 * 60 * 1000;
}

/**
 * 추가 DB 테이블 없이 기존 walks 배열만으로 이번 주(월~일, KST 기준) 7칸 완주 도장판 계산
 * 주 5일 이상 완주 시 '동네 클로버 화관 프레임' 무료 보상 해금
 */
export function buildWeeklyStampBoard(walks: WalkRecord[], now: Date = new Date()): WeeklyStampBoard {
  const mondayStartMs = getKstMondayStartMs(now);
  const nextMondayMs = mondayStartMs + 7 * 24 * 60 * 60 * 1000;

  const days: StampDaySlot[] = DAY_LABELS.map((label, dayIndex) => ({
    dayIndex,
    label,
    done: false,
    walkCount: 0,
    distanceM: 0,
  }));

  for (const w of walks) {
    const ts = new Date(w.ended_at || w.created_at).getTime();
    if (Number.isNaN(ts) || ts < mondayStartMs || ts >= nextMondayMs) continue;
    const dayIdx = Math.min(6, Math.max(0, Math.floor((ts - mondayStartMs) / (24 * 60 * 60 * 1000))));
    days[dayIdx].done = true;
    days[dayIdx].walkCount += 1;
    days[dayIdx].distanceM += w.distance_m;
  }

  const completedDays = days.filter((d) => d.done).length;
  const targetDays = 5;
  return {
    days,
    completedDays,
    targetDays,
    cloverRewardUnlocked: completedDays >= targetDays,
    remainingForReward: Math.max(0, targetDays - completedDays),
  };
}

export function formatStampDateBadge(isoDate?: string): string {
  const d = isoDate ? new Date(isoDate) : new Date();
  const { month, day } = toKstDateParts(Number.isNaN(d.getTime()) ? new Date() : d);
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `🐾 산책 완료! ${mm}.${dd}`;
}
