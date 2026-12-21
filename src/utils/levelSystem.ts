export interface WalkKingLevel {
  lv: number;
  id: string;
  name: string;
  minKm: number;
  nextKm: number | null;
  badgeColor: string;
  bgClass: string;
  textClass: string;
  pillClass: string;
  emoji: string;
  trailName: string;
  trailIcon: string;
  trailGlowClass: string;
}

/**
 * 산책왕 오리지널 6단계 계급 및 레벨 연동 발자국 업그레이드 체계 (v1.2.2)
 * 누적 산책 거리(km)에 따라 동네 산책 계급과 트랙 발자국이 자동으로 진화합니다.
 */
export const WALKKING_LEVELS: WalkKingLevel[] = [
  {
    lv: 1,
    id: 'lv1_neighborhood',
    name: '집 앞 마실견',
    minKm: 0,
    nextKm: 10,
    badgeColor: '#a3e635',
    bgClass: 'bg-lime-400',
    textClass: 'text-lime-300',
    pillClass: 'bg-lime-500/20 text-lime-300 border-lime-500/40',
    emoji: '🌱',
    trailName: '새싹 발자국',
    trailIcon: '🌱',
    trailGlowClass: 'drop-shadow-[0_0_5px_rgba(163,230,53,0.8)]',
  },
  {
    lv: 2,
    id: 'lv2_alley',
    name: '골목 탐험가',
    minKm: 10,
    nextKm: 30,
    badgeColor: '#34d399',
    bgClass: 'bg-emerald-400',
    textClass: 'text-emerald-300',
    pillClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    emoji: '🐾',
    trailName: '에메랄드 발자국',
    trailIcon: '🐾',
    trailGlowClass: 'drop-shadow-[0_0_7px_rgba(52,211,153,0.9)]',
  },
  {
    lv: 3,
    id: 'lv3_park',
    name: '공원 단골손님',
    minKm: 30,
    nextKm: 80,
    badgeColor: '#2dd4bf',
    bgClass: 'bg-teal-400',
    textClass: 'text-teal-300',
    pillClass: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
    emoji: '🌳',
    trailName: '숲바람 발자국',
    trailIcon: '🍃',
    trailGlowClass: 'drop-shadow-[0_0_8px_rgba(45,212,191,0.95)]',
  },
  {
    lv: 4,
    id: 'lv4_sheriff',
    name: '동네 보안관',
    minKm: 80,
    nextKm: 200,
    badgeColor: '#38bdf8',
    bgClass: 'bg-sky-400',
    textClass: 'text-sky-300',
    pillClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    emoji: '🏅',
    trailName: '스카이 스타 발자국',
    trailIcon: '💠',
    trailGlowClass: 'drop-shadow-[0_0_9px_rgba(56,189,248,0.95)]',
  },
  {
    lv: 5,
    id: 'lv5_captain',
    name: '일산 산책대장',
    minKm: 200,
    nextKm: 500,
    badgeColor: '#fbbf24',
    bgClass: 'bg-amber-400',
    textClass: 'text-amber-300',
    pillClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    emoji: '👑',
    trailName: '황금 왕관 발자국',
    trailIcon: '✨',
    trailGlowClass: 'drop-shadow-[0_0_10px_rgba(251,191,36,1)]',
  },
  {
    lv: 6,
    id: 'lv6_legend',
    name: '전설의 산책왕',
    minKm: 500,
    nextKm: null,
    badgeColor: '#e879f9',
    bgClass: 'bg-fuchsia-400',
    textClass: 'text-fuchsia-300',
    pillClass: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40',
    emoji: '🌟',
    trailName: '오로라 전설 발자국',
    trailIcon: '🌟',
    trailGlowClass: 'drop-shadow-[0_0_12px_rgba(232,121,249,1)]',
  },
];

export function getLevelByDistanceM(totalDistanceM: number): {
  current: WalkKingLevel;
  next: WalkKingLevel | null;
  progressPercent: number;
  remainingKm: number;
} {
  const totalKm = Math.max(0, totalDistanceM) / 1000;
  let idx = 0;
  for (let i = 0; i < WALKKING_LEVELS.length; i++) {
    if (totalKm >= WALKKING_LEVELS[i].minKm) {
      idx = i;
    }
  }
  const current = WALKKING_LEVELS[idx];
  const next = idx + 1 < WALKKING_LEVELS.length ? WALKKING_LEVELS[idx + 1] : null;
  if (current.nextKm === null) {
    return { current, next: null, progressPercent: 100, remainingKm: 0 };
  }
  const span = current.nextKm - current.minKm;
  const progress = Math.min(100, Math.max(0, ((totalKm - current.minKm) / span) * 100));
  return {
    current,
    next,
    progressPercent: Math.round(progress),
    remainingKm: Math.max(0, Number((current.nextKm - totalKm).toFixed(1))),
  };
}
