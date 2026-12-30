import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAuthCallbackUrl, supabase } from '../lib/supabase';

interface LoginPageProps {
  onEnterDemo: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onEnterDemo }) => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState<'anon' | 'kakao' | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleAnonymousStart = async () => {
    if (!supabase) {
      onEnterDemo();
      navigate('/', { replace: true });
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
      navigate('/', { replace: true });
    } catch (e) {
      setAuthError(`바로 시작 중 오류: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSubmitting(null);
    }
  };

  const handleKakaoLogin = async () => {
    if (!supabase) {
      onEnterDemo();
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
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center px-6 text-center">
      <div className="text-6xl mb-4">🐾</div>
      <h1 className="text-3xl font-black tracking-tight">나는야 산책왕이될꺼야</h1>
      <p className="text-sm text-slate-400 mt-2 max-w-xs break-keep">
        설치·로그인 없이 바로 시작하는 전국 강아지·솜뭉치 산책 랭킹 & 월간 랜드마크 챌린지
      </p>

      <div className="mt-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2 max-w-xs">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>동네 정보·이동 경로·집 주소는 서버에 절대 저장하지 않습니다.</span>
      </div>

      {authError && (
        <div className="mt-4 w-full max-w-xs rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-[11px] text-rose-200 break-all text-left">
          {authError}
        </div>
      )}

      <div className="w-full max-w-xs mt-8 space-y-3">
        <button
          type="button"
          disabled={submitting !== null}
          onClick={() => void handleAnonymousStart()}
          className="w-full py-4 rounded-2xl bg-amber-400 text-slate-950 font-black text-base disabled:opacity-60"
        >
          {submitting === 'anon' ? '프로필 생성 중...' : '⚡ 로그인 없이 바로 시작하기'}
        </button>
        <button
          type="button"
          disabled={submitting !== null}
          onClick={() => void handleKakaoLogin()}
          className="w-full py-3 rounded-2xl bg-[#FEE500]/90 text-[#191919] font-extrabold text-xs disabled:opacity-60"
        >
          {submitting === 'kakao' ? '카카오 로그인 연결 중...' : '카카오로 시작하기 (기존 계정 / 백업)'}
        </button>
        <button
          type="button"
          onClick={onEnterDemo}
          className="w-full py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold"
        >
          체험 모드로 먼저 둘러보기
        </button>
      </div>
    </div>
  );
};
