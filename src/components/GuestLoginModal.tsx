import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { getAuthCallbackUrl, supabase } from '../lib/supabase';

interface GuestLoginModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onEnterDemoFallback?: () => void;
}

export const GuestLoginModal: React.FC<GuestLoginModalProps> = ({
  open,
  reason,
  onClose,
  onEnterDemoFallback,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  if (!open) return null;

  const handleKakaoStart = async () => {
    if (!supabase) {
      onEnterDemoFallback?.();
      onClose();
      return;
    }
    setSubmitting(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'kakao',
        options: { redirectTo: getAuthCallbackUrl() },
      });
      if (error) setAuthError(error.message);
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-login-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700/80 p-6 text-white shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 text-[11px] font-bold">
              🐾 전국 산책왕 1초 시작
            </span>
            <h2 id="guest-login-title" className="text-lg font-black mt-2 break-keep">
              {reason || '카카오 1초 로그인하고 우리 아이도 트랙에 올려보세요!'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-400 mt-2 leading-relaxed break-keep">
          별도 앱 설치나 동네 입력 없이 카카오로 바로 시작하고, 전국 강아지·솜뭉치 트랙과 월간 랜드마크 챌린지에 함께 도전해 보세요.
        </p>

        <div className="mt-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 text-[11px] text-emerald-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>집 주소·이동 경로(지도)는 서버에 단 1바이트도 저장하지 않습니다.</span>
        </div>

        <div className="mt-5 space-y-2.5">
          {authError && (
            <div className="rounded-2xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-[11px] text-red-300 break-words">{authError}</div>
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleKakaoStart()}
            className="w-full py-3.5 rounded-2xl bg-[#FEE500] text-[#191919] font-black text-sm disabled:opacity-60"
          >
            {submitting ? '카카오 로그인 연결 중...' : '카카오로 1초 만에 시작하기'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-2xl bg-slate-800/80 text-slate-300 text-xs font-bold hover:bg-slate-800"
          >
            조금 더 구경하기
          </button>
        </div>
      </div>
    </div>
  );
};
