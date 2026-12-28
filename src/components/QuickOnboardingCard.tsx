import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Footprints, X } from 'lucide-react';

export const ONBOARDING_DISMISSED_KEY = 'walkking_onboarding_dismissed_v1';

function isOnboardingDismissed(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(ONBOARDING_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export const QuickOnboardingCard: React.FC = () => {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState<boolean>(() => isOnboardingDismissed());

  if (dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(ONBOARDING_DISMISSED_KEY, '1');
      }
    } catch {
      // Safari 프라이빗 모드 등 저장 제한 시 무시
    }
  };

  return (
    <section
      aria-label="10초 시작 가이드"
      className="rounded-2xl bg-slate-900/90 border border-amber-400/30 p-3.5 space-y-2.5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-black text-amber-300">🐾 처음 오셨나요? 10초 만에 시작해요</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            집 주소·이동 경로는 서버에 저장하지 않고 거리만 기록해요
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="다시 보지 않기"
          className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800"
        >
          <span>다시 보지 않기</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-2 py-2">
          <p className="text-[11px] font-black text-emerald-300">① 산책 시작</p>
          <p className="text-[10px] text-slate-400 mt-0.5">50m만 걸어도 OK</p>
        </div>
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-2 py-2">
          <p className="text-[11px] font-black text-amber-300">② 트랙 랭킹</p>
          <p className="text-[10px] text-slate-400 mt-0.5">전국 실시간 반영</p>
        </div>
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-2 py-2">
          <p className="text-[11px] font-black text-sky-300">③ 포토카드</p>
          <p className="text-[10px] text-slate-400 mt-0.5">완주 스탬프 저장</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate('/')}
        className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs py-2.5 transition"
      >
        <Footprints className="w-4 h-4" />
        지금 첫 산책 시작하기
      </button>
    </section>
  );
};
