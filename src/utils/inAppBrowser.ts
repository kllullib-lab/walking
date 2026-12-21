export type MobilePlatform = 'android' | 'ios' | 'other';

export interface InAppBrowserInfo {
  isInApp: boolean;
  appName: string | null;
  platform: MobilePlatform;
}

const IN_APP_PATTERNS: Array<{ regex: RegExp; name: string }> = [
  { regex: /KAKAOTALK/i, name: '카카오톡' },
  { regex: /Instagram/i, name: '인스타그램' },
  { regex: /Daangn|Karrot/i, name: '당근' },
  { regex: /NAVER\(inapp|NAVER/i, name: '네이버' },
  { regex: /FBAN|FBAV/i, name: '페이스북' },
  { regex: /Line\//i, name: '라인' },
];

export function detectInAppBrowser(userAgent: string): InAppBrowserInfo {
  const ua = userAgent || '';
  const platform: MobilePlatform = /Android/i.test(ua)
    ? 'android'
    : /iPhone|iPad|iPod/i.test(ua)
      ? 'ios'
      : 'other';

  for (const item of IN_APP_PATTERNS) {
    if (item.regex.test(ua)) {
      return { isInApp: true, appName: item.name, platform };
    }
  }

  return { isInApp: false, appName: null, platform };
}

/**
 * 안드로이드 인앱 브라우저에서 Chrome 외부 브라우저로 1탭 전환하는 intent URL 생성
 */
export function buildAndroidChromeIntentUrl(currentHref: string): string {
  const cleaned = currentHref.replace(/^https?:\/\//i, '');
  const scheme = /^http:\/\//i.test(currentHref) ? 'http' : 'https';
  return `intent://${cleaned}#Intent;scheme=${scheme};package=com.android.chrome;end`;
}
