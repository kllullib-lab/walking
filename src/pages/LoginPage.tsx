import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { getAuthCallbackUrl, supabase } from '../lib/supabase';

interface LoginPageProps {
  onEnterDemo: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onEnterDemo }) => {
  const [authError, setAuthError] = useState<string | null>(null);
  const handleKakaoLogin = async () => {
    if (!supabase) {
      onEnterDemo();
      return;
    }
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'kakao',
        options: { redirectTo: getAuthCallbackUrl() },
      });
      if (error) setAuthError(error.message);
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center px-6 text-center">
      <div className="text-6xl mb-4">🐾</div>
      <h1 className="text-3xl font-black tracking-tight">나는야 산책왕이될꺼야</h1>
      <p className="text-sm text-slate-400 mt-2 max-w-xs break-keep">
        설치 없이 1초 만에 시작하는 전국 강아지·솜뭉치 산책 랭킹 & 월간 랜드마크 챌린지
      </p>

      <div className="mt-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2 max-w-xs">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>동네 정보·이동 경로·집 주소는 서버에 절대 저장하지 않습니다.</span>
      </div>

      <div className="w-full max-w-xs mt-8 space-y-3">
        {authError && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300 break-words">{authError}</div>
        )}
        <button
          type="button"
          onClick={() => void handleKakaoLogin()}
          className="w-full py-4 rounded-2xl bg-[#FEE500] text-[#191919] font-black text-base"
        >
          카카오로 1초 만에 시작하기
        </button>
        <button
          type="button"
          onClick={onEnterDemo}
          className="w-full py-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold"
        >
          체험 모드로 먼저 둘러보기
        </button>
      </div>
    </div>
  );
};
