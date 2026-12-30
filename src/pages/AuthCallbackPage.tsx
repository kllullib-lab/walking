import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      const search = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const error = search.get('error') || hash.get('error');
      const errorCode = search.get('error_code') || hash.get('error_code');
      const errorDescription =
        search.get('error_description') || hash.get('error_description');
      if (error || errorCode || errorDescription) {
        setErrorText(
          [error, errorCode, errorDescription].filter(Boolean).join(' / '),
        );
        return;
      }
      if (!supabase) {
        navigate('/', { replace: true });
        return;
      }
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        navigate('/', { replace: true });
        return;
      }
      const code = search.get('code');
      if (code) {
        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          setErrorText(exchangeError.message);
          return;
        }
        navigate('/', { replace: true });
        return;
      }
      setErrorText('로그인 정보를 확인할 수 없습니다. 다시 시도해 주세요.');
    };
    void run();
  }, [navigate]);

  if (!errorText) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <div className="text-4xl animate-bounce">🐾</div>
        <p className="text-xs font-bold text-slate-400">
          산책왕 계정을 불러오는 중...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-3xl bg-red-500/10 border border-red-500/40 p-6">
        <h1 className="text-lg font-black text-red-300">로그인에 실패했어요</h1>
        <p className="mt-3 text-xs text-red-200 break-words leading-relaxed">
          {errorText}
        </p>
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => navigate('/leaderboard', { replace: true })}
            className="w-full py-3.5 rounded-2xl bg-[#FEE500] text-[#191919] font-black text-sm"
          >
            로그인 다시 시도하기
          </button>
          <button
            type="button"
            onClick={() => navigate('/leaderboard', { replace: true })}
            className="w-full py-2.5 rounded-2xl bg-slate-800/80 text-slate-300 text-xs font-bold"
          >
            트랙으로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
};
