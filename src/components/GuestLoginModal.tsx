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
  const [submitting, setSubmitting] = useState<'anon' | 'kakao' | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  if (!open) return null;

  const handleAnonymousStart = async () => {
    if (!supabase) {
      onEnterDemoFallback?.();
      onClose();
      return;
    }
    setAuthError(null);
    setSubmitting('anon');
    try {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) {
        setAuthError(
          `바로 시작 실패: ${error.message} (Supabase Authentication → Providers → Anonymous Sign-Ins 활성화 확인)`
        );
        return;
      }
      onClose();
    } catch (e) {
      setAuthError(`바로 시작 중 오류: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSubmitting(null);
    }
  };

  const handleKakaoStart = async () => {
    if (!supabase) {
      onEnterDemoFallback?.();
      onClose();
      return;
    }
    setAuthError(null);
    setSubmitting('kakao');
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'kakao',
        options: { redirectTo: getAuthCallbackUrl() },
      });
      if (error) {
        setAuthError(`카카오 로그인 시작 실패: ${error.message}`);
      }
    } catch (e) {
      setAuthError(`카카오 로그인 중 오류: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSubmitting(null);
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
              ⚡ 설치·로그인 없이 1초 시작
            </span>
            <h2 id="guest-login-title" className="text-lg font-black mt-2 break-keep">
              {reason || '로그인 없이 우리 아이 프로필만 만들고 바로 시작하세요!'}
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
          가입이나 로그인 없이 바로 전국 산책 트랙을 이용할 수 있어요. 나중에 <strong>계정 설정</strong>에서 카카오를 연결하면 기기를 바꿔도 기록이 유지됩니다.
        </p>

        <div className="mt-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 text-[11px] text-emerald-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>집 주소·이동 경로(지도)는 서버에 단 1바이트도 저장하지 않습니다.</span>
        </div>

        {authError && (
          <div className="mt-3 rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-[11px] text-rose-200 break-all">
            {authError}
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={submitting !== null}
            onClick={() => void handleAnonymousStart()}
            className="w-full py-3.5 rounded-2xl bg-amber-400 text-slate-950 font-black text-sm disabled:opacity-60"
          >
            {submitting === 'anon' ? '프로필 생성 중...' : '⚡ 로그인 없이 바로 시작하기'}
          </button>
          <button
            type="button"
            disabled={submitting !== null}
            onClick={() => void handleKakaoStart()}
            className="w-full py-3 rounded-2xl bg-[#FEE500]/90 text-[#191919] font-extrabold text-xs disabled:opacity-60"
          >
            {submitting === 'kakao' ? '카카오 로그인 연결 중...' : '카카오로 시작하기 (기존 계정 / 백업)'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-2xl bg-slate-800/80 text-slate-300 text-xs font-bold hover:bg-slate-800"
          >
            조금 더 구경하기
          </button>
        </div>
      </div>
    </div>
  );
};
