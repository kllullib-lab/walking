import type { WalkRecord } from '../types/database';

export interface MonthlyThemeStage {
  tier: 1 | 2 | 3;
  label: string;
  badge: string;
  targetM: number;
}

export interface MonthlyThemeDefinition {
  month: number; // 1..12
  emoji: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  landmarkFact: string;
  stages: [MonthlyThemeStage, MonthlyThemeStage, MonthlyThemeStage];
}

export const DEFAULT_MONTHLY_STAGES: [MonthlyThemeStage, MonthlyThemeStage, MonthlyThemeStage] = [
  { tier: 1, label: '브론즈', badge: '🥉', targetM: 5000 },
  { tier: 2, label: '실버', badge: '🥈', targetM: 15000 },
  { tier: 3, label: '골드 완주', badge: '🥇', targetM: 25000 },
];

export const MONTHLY_THEMES: MonthlyThemeDefinition[] = [
  {
    month: 1,
    emoji: '🏞️',
    title: '일산 호수공원 5바퀴 완주',
    shortTitle: '일산 호수공원',
    subtitle: '새해 첫 산책, 호수공원 5바퀴 거리(25km)에 도전해 보세요!',
    landmarkFact: '호수공원 1바퀴 약 4.7km',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 2,
    emoji: '🏙️',
    title: '롯데월드타워 45배 정복',
    shortTitle: '롯데월드타워 45배',
    subtitle: '국내 최고층 555m 타워를 45번 오르는 25km 산책 챌린지!',
    landmarkFact: '롯데월드타워 높이 555m × 45',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 3,
    emoji: '🌉',
    title: '한강 다리 25개 건너기',
    shortTitle: '한강 다리 종주',
    subtitle: '봄바람 맞으며 한강 다리를 하나씩 건너는 전국 산책!',
    landmarkFact: '한강 다리 평균 약 1km × 25',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 4,
    emoji: '🌸',
    title: '여의도 벚꽃길 15바퀴 투어',
    shortTitle: '여의도 벚꽃길',
    subtitle: '흩날리는 벚꽃 감성으로 전국 견주들과 함께 걸어요!',
    landmarkFact: '윤중로 벚꽃길 약 1.7km × 15',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 5,
    emoji: '⛰️',
    title: '북한산 둘레길 숲속 탐험',
    shortTitle: '북한산 둘레길',
    subtitle: '푸른 5월, 숲길 따라 발바닥 도장을 채워보세요!',
    landmarkFact: '북한산 둘레길 핵심 구간 25km',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 6,
    emoji: '🌊',
    title: '해운대~광안리 해변 산책',
    shortTitle: '부산 해변 투어',
    subtitle: '시원한 바닷바람 따라 부산 해안선을 완주해 보세요!',
    landmarkFact: '해운대~광안리 왕복 3회 25km',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 7,
    emoji: '🌳',
    title: '서울숲~올림픽공원 그린웨이',
    shortTitle: '도심 숲 그린웨이',
    subtitle: '한여름 그늘 산책길로 시원하게 25km 채우기!',
    landmarkFact: '도심 공원 연결 코스 25km',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 8,
    emoji: '🌙',
    title: '한강 야경 달빛 산책',
    shortTitle: '한강 달빛 산책',
    subtitle: '무더위를 피해 선선한 밤공기 속 안전 산책 챌린지!',
    landmarkFact: '반포~여의도 야경 코스 25km',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 9,
    emoji: '🍂',
    title: '경주 첨성대 역사길 투어',
    shortTitle: '경주 역사길',
    subtitle: '가을 문턱, 천년 고도를 걷는 기분으로 25km 도전!',
    landmarkFact: '황리단길~첨성대 순환 25km',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 10,
    emoji: '🍁',
    title: '설악산 단풍길 트레킹',
    shortTitle: '설악산 단풍길',
    subtitle: '단풍 절정 10월, 전국 견주들의 가을 산책 시즌!',
    landmarkFact: '설악산 단풍 명소 구간 25km',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 11,
    emoji: '🍊',
    title: '제주 올레길 7코스 완주',
    shortTitle: '제주 올레길',
    subtitle: '늦가을 제주 바닷길을 걷듯 여유롭게 완주해 보세요!',
    landmarkFact: '올레 7코스+해안산책 25km',
    stages: DEFAULT_MONTHLY_STAGES,
  },
  {
    month: 12,
    emoji: '❄️',
    title: '남산 N서울타워 눈꽃길',
    shortTitle: '남산 눈꽃길',
    subtitle: '연말 감성 가득한 남산 둘레길 3바퀴(25km) 완주 도전!',
    landmarkFact: '남산 둘레길 1바퀴 약 8.3km × 3',
    stages: DEFAULT_MONTHLY_STAGES,
  },
];

/** UTC 기준 시각을 한국 시각(KST, UTC+9) 연·월로 변환 */
export function getKstYearMonth(now: Date = new Date()): { year: number; month: number } {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kstDate = new Date(kstMs);
  return {
    year: kstDate.getUTCFullYear(),
    month: kstDate.getUTCMonth() + 1,
  };
}

export function getCurrentMonthlyTheme(now: Date = new Date()): MonthlyThemeDefinition {
  const { month } = getKstYearMonth(now);
  return MONTHLY_THEMES.find((t) => t.month === month) ?? MONTHLY_THEMES[0];
}

export function getNextMonthlyTheme(now: Date = new Date()): MonthlyThemeDefinition {
  const { month } = getKstYearMonth(now);
  const nextMonth = month === 12 ? 1 : month + 1;
  return MONTHLY_THEMES.find((t) => t.month === nextMonth) ?? MONTHLY_THEMES[0];
}

/** 현재 KST 연·월에 해당하는 산책 거리(m) 합산 */
export function computeMonthlyWalkDistanceM(
  walks: Pick<WalkRecord, 'distance_m' | 'ended_at'>[],
  now: Date = new Date()
): number {
  const target = getKstYearMonth(now);
  return walks.reduce((sum, w) => {
    const dt = new Date(w.ended_at);
    if (Number.isNaN(dt.getTime())) return sum;
    const ym = getKstYearMonth(dt);
    if (ym.year === target.year && ym.month === target.month) {
      return sum + Math.max(0, Number(w.distance_m) || 0);
    }
    return sum;
  }, 0);
}

export interface MonthlyThemeProgress {
  theme: MonthlyThemeDefinition;
  nextTheme: MonthlyThemeDefinition;
  monthlyDistanceM: number;
  maxTargetM: number;
  progressPercent: number;
  achievedTier: 0 | 1 | 2 | 3;
  currentStage: MonthlyThemeStage | null;
  nextStage: MonthlyThemeStage | null;
  remainingToNextM: number;
  isCompleted: boolean;
  stagesWithStatus: Array<MonthlyThemeStage & { achieved: boolean }>;
}

export function computeMonthlyThemeProgress(
  monthlyDistanceM: number,
  now: Date = new Date()
): MonthlyThemeProgress {
  const safeDistance = Math.max(0, Math.round(monthlyDistanceM || 0));
  const theme = getCurrentMonthlyTheme(now);
  const nextTheme = getNextMonthlyTheme(now);
  const maxTargetM = theme.stages[theme.stages.length - 1].targetM;

  const stagesWithStatus = theme.stages.map((s) => ({
    ...s,
    achieved: safeDistance >= s.targetM,
  }));

  let achievedTier: 0 | 1 | 2 | 3 = 0;
  let currentStage: MonthlyThemeStage | null = null;
  for (const s of theme.stages) {
    if (safeDistance >= s.targetM) {
      achievedTier = s.tier;
      currentStage = s;
    }
  }

  const nextStage = theme.stages.find((s) => safeDistance < s.targetM) ?? null;
  const remainingToNextM = nextStage ? Math.max(0, nextStage.targetM - safeDistance) : 0;
  const progressPercent = Math.min(100, Math.round((safeDistance / maxTargetM) * 100));

  return {
    theme,
    nextTheme,
    monthlyDistanceM: safeDistance,
    maxTargetM,
    progressPercent,
    achievedTier,
    currentStage,
    nextStage,
    remainingToNextM,
    isCompleted: achievedTier === 3,
    stagesWithStatus,
  };
}
