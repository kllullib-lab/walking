import React, { useMemo, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { buildAndroidChromeIntentUrl, detectInAppBrowser } from '../utils/inAppBrowser';

const DISMISS_KEY = 'walkking_inapp_banner_dismissed';

export const InAppBrowserBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const info = useMemo(() => {
    if (typeof navigator === 'undefined') {
      return { isInApp: false, appName: null, platform: 'other' as const };
    }
    return detectInAppBrowser(navigator.userAgent);
  }, []);

  if (!info.isInApp || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // sessionStorage 차단 환경 무시
    }
  };

  const handleOpenChrome = () => {
    if (typeof window === 'undefined') return;
    window.location.href = buildAndroidChromeIntentUrl(window.location.href);
  };

  return (
    <div
      role="region"
      aria-label="외부 브라우저 전환 안내"
      className="bg-sky-500 text-slate-950 text-[11px] font-bold py-2 px-3 flex items-center justify-between gap-2"
    >
      <div className="flex-1 min-w-0 leading-snug">
        {info.platform === 'android' ? (
          <span>
            🌐 {info.appName} 인앱 브라우저에서는 GPS·사진 저장이 제한될 수 있어요.
          </span>
        ) : (
          <span>
            🌐 {info.appName} 인앱 화면이에요! 우측 상단 <strong>⋮ / ··· → Safari로 열기</strong>를 눌러주세요.
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {info.platform === 'android' && (
          <button
            type="button"
            onClick={handleOpenChrome}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 text-sky-300 text-[11px] font-black"
          >
            <ExternalLink className="w-3 h-3" />
            Chrome 열기
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="인앱 안내 닫기"
          className="p-1 rounded-lg bg-slate-950/15 hover:bg-slate-950/25 text-slate-950"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
