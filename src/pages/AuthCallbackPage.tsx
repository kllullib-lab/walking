import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { parseOAuthCallbackParams } from '../utils/authCallback';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const completeAuth = async () => {
      const parsed = parseOAuthCallbackParams(window.location.search, window.location.hash);

      if (parsed.errorMessage) {
        if (active) {
          setErrorMessage(parsed.errorMessage);
          setHint(parsed.hint);
        }
        return;
      }

      if (!supabase) {
        navigate('/leaderboard', { replace: true });
        return;
      }

      // 1) detectSessionInUrl이 이미 PKCE 코드를 교환했는지 선확인 (중복 교환 방지)
      const { data: initialData, error: initialErr } = await supabase.auth.getSession();
      if (!active) return;

      if (initialErr) {
        setErrorMessage(`세션 확인 실패: ${initialErr.message}`);
        return;
      }

      if (initialData.session) {
        navigate('/', { replace: true });
        return;
      }

      // 2) 세션이 아직 없고 ?code=가 있으면 명시적 교환
      if (parsed.code) {
        const { data: exchanged, error: exchangeErr } = await supabase.auth.exchangeCodeForSession(
          parsed.code
        );
        if (!active) return;

        if (exchangeErr) {
          setErrorMessage(`인증 코드 교환 실패: ${exchangeErr.message}`);
          return;
        }

        if (exchanged.session) {
          navigate('/', { replace: true });
          return;
        }
      }

      setErrorMessage('로그인 세션을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    };

    void completeAuth();
    return () => {
      active = false;
    };
  }, [navigate]);

  if (errorMessage) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center px-6 text-center">
        <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-rose-500/40 p-6 space-y-4 shadow-2xl">
          <div className="text-3xl">⚠️</div>
          <h1 className="text-lg font-black text-rose-300">카카오 로그인을 완료하지 못했어요</h1>
          {hint && <p className="text-xs text-amber-200 leading-relaxed break-keep">{hint}</p>}
          <p className="text-[11px] text-slate-300 bg-slate-950/90 border border-slate-800 rounded-xl p-3 break-all text-left font-mono">
            {errorMessage}
          </p>
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="w-full py-3 rounded-2xl bg-[#FEE500] text-[#191919] font-black text-sm"
            >
              로그인 다시 시도하기
            </button>
            <button
              type="button"
              onClick={() => navigate('/leaderboard', { replace: true })}
              className="w-full py-2.5 rounded-2xl bg-slate-800 text-slate-300 text-xs font-bold"
            >
              트랙으로 돌아가기
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
      <div className="text-4xl animate-bounce">🐾</div>
      <p className="text-xs font-bold text-slate-400">카카오 로그인 확인 중...</p>
    </div>
  );
};
