/**
 * 2027 새해 산책 다짐 4종 프리셋 유틸 (v1.3.5 · WK-74A)
 * - DB 스키마 변경 0건 (클라이언트 localStorage 및 Canvas 포토카드 전용)
 * - 허용된 4종 프리셋 ID 외 입력은 안전하게 null 처리
 */

export type NewYearResolutionId = 'km100' | 'daily15' | 'lake5' | 'healthy';

export interface NewYearResolutionPreset {
  id: NewYearResolutionId;
  emoji: string;
  label: string;
  cardText: string;
}

export const NEW_YEAR_RESOLUTION_STORAGE_KEY = 'walkking_ny2027_resolution_v135';

export const NEW_YEAR_RESOLUTIONS: readonly NewYearResolutionPreset[] = [
  {
    id: 'km100',
    emoji: '🔥',
    label: '올해는 100km 도전',
    cardText: '🔥 2027 다짐 · 올해는 100km 도전!',
  },
  {
    id: 'daily15',
    emoji: '⏰',
    label: '매일 15분 약속',
    cardText: '⏰ 2027 다짐 · 매일 15분 산책 약속!',
  },
  {
    id: 'lake5',
    emoji: '🌊',
    label: '호수공원 5바퀴 완주',
    cardText: '🌊 2027 다짐 · 호수공원 5바퀴 완주!',
  },
  {
    id: 'healthy',
    emoji: '💛',
    label: '건강하게 오래 걷자',
    cardText: '💛 2027 다짐 · 건강하게 오래 걷자!',
  },
] as const;

export function getResolutionById(
  id: string | null | undefined
): NewYearResolutionPreset | null {
  if (!id || typeof id !== 'string') return null;
  const trimmed = id.trim();
  return NEW_YEAR_RESOLUTIONS.find((item) => item.id === trimmed) ?? null;
}

export function formatResolutionBadge(id: string | null | undefined): string | null {
  const preset = getResolutionById(id);
  return preset ? preset.cardText : null;
}

export function loadSavedResolutionId(): NewYearResolutionId | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(NEW_YEAR_RESOLUTION_STORAGE_KEY);
    return getResolutionById(raw)?.id ?? null;
  } catch {
    return null;
  }
}

export function saveResolutionId(id: NewYearResolutionId | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!id) {
      window.localStorage.removeItem(NEW_YEAR_RESOLUTION_STORAGE_KEY);
      return;
    }
    const valid = getResolutionById(id);
    if (valid) {
      window.localStorage.setItem(NEW_YEAR_RESOLUTION_STORAGE_KEY, valid.id);
    }
  } catch {
    // private browsing / storage quota safe ignore
  }
}
