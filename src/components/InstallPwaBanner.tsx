import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'walkking_a2hs_dismissed_v121';

export const InstallPwaBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosHint, setIsIosHint] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (dismissed) return;
    // 이미 홈화면 앱(standalone)으로 실행 중이면 표시하지 않음
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) {
      setDismissed(true);
      return;
    }

    const ua = window.navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    if (isIos && isSafari) {
      setIsIosHint(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, [dismissed]);

  if (dismissed || (!deferredPrompt && !isIosHint)) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') handleDismiss();
  };

  return (
    <div className="max-w-md mx-auto px-4 pt-3">
      <div className="rounded-2xl bg-slate-900 border border-amber-400/40 px-3.5 py-2.5 flex items-center justify-between gap-2.5 shadow-lg">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-black text-amber-300">
            📲 홈 화면에 추가하면 앱처럼 1초 실행!
          </div>
          {isIosHint ? (
            <p className="text-[11px] text-slate-300 mt-0.5 flex items-center gap-1 flex-wrap">
              하단 <Share className="w-3.5 h-3.5 inline text-sky-400" /> 공유 버튼 →{' '}
              <strong>홈 화면에 추가</strong>
            </p>
          ) : (
            <p className="text-[11px] text-slate-400 mt-0.5">
              앱스토어 없이 무료 설치 · 산책 바로 시작
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-black"
            >
              <Download className="w-3.5 h-3.5" />
              설치
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="홈 화면 추가 안내 닫기"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
