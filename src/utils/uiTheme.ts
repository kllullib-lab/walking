export type UiThemeMode = 'simple' | 'dark';

export const UI_THEME_STORAGE_KEY = 'walkking_ui_theme_v1';
export const DEFAULT_UI_THEME: UiThemeMode = 'simple';

export function sanitizeUiTheme(value: unknown): UiThemeMode {
  return value === 'dark' ? 'dark' : 'simple';
}

export function getNextUiTheme(current: UiThemeMode): UiThemeMode {
  return current === 'simple' ? 'dark' : 'simple';
}

export function getStoredUiTheme(): UiThemeMode {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_UI_THEME;
    }
    const raw = window.localStorage.getItem(UI_THEME_STORAGE_KEY);
    return sanitizeUiTheme(raw);
  } catch {
    return DEFAULT_UI_THEME;
  }
}

export function saveUiTheme(mode: UiThemeMode): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(UI_THEME_STORAGE_KEY, mode);
    }
  } catch {
    // 저장소 제한 환경에서도 무시하고 메모리 상태 유지
  }
}

export function applyUiThemeToDocument(mode: UiThemeMode): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-ui-theme', mode);
  }
}
