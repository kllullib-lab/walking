import React, { useEffect, useState } from 'react';
import { Sparkles, Check, Clock } from 'lucide-react';
import type { EquippedCosmetics, WalkRecord } from '../types/database';
import {
  NEWYEAR_2027_FRAME_ID,
  getNewYearChallengeState,
  getNewYearCountdown,
} from '../utils/newYearChallenge';

interface NewYearChallengeBannerProps {
  walks: Pick<WalkRecord, 'distance_m' | 'ended_at'>[];
  cosmetics?: EquippedCosmetics;
  onEquipNewYearFrame?: () => void;
  now?: Date;
}

export const NewYearChallengeBanner: React.FC<NewYearChallengeBannerProps> = ({
  walks,
  cosmetics,
  onEquipNewYearFrame,
  now,
}) => {
  const [liveNow, setLiveNow] = useState<Date>(() => now ?? new Date());
  const [detailOpen, setDetailOpen] = useState(false);
  const effectiveNow = now ?? liveNow;
  const state = getNewYearChallengeState(walks, effectiveNow);
  const countdown = getNewYearCountdown(effectiveNow);

  useEffect(() => {
    if (now || state.phase !== 'teaser') return;
    const timer = window.setInterval(() => setLiveNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [now, state.phase]);

  if (state.phase === 'before' || state.phase === 'ended') {
    return null;
  }

  const isEquipped = cosmetics?.frame === NEWYEAR_2027_FRAME_ID;

  if (state.phase === 'teaser') {
    return (
      <>
        <button type="button" onClick={() => setDetailOpen(true)} className="w-full rounded-2xl bg-gradient-to-r from-amber-500/15 via-yellow-400/10 to-orange-500/15 border border-amber-400/40 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left">
          <span className="text-xs font-black text-slate-900 truncate">🌅 2027 새해 첫 산책 챌린지</span>
          <span className="text-[11px] font-black text-amber-800 shrink-0">{countdown.badgeText}</span>
        </button>
        {detailOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setDetailOpen(false)}>
            <div className="w-full max-w-sm rounded-3xl bg-white p-5 space-y-2" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-base font-black text-slate-900">🌅 2027 새해 첫 산책 챌린지</h3>
              <p className="text-xs font-bold text-amber-800">{countdown.badgeText} · {state.periodLabel}</p>
              <p className="text-sm text-slate-700">1월 첫 주 1회만 걸어도 '{state.title}' 칭호 + 황금 프레임 자동 지급!</p>
              <button type="button" onClick={() => setDetailOpen(false)} className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black">닫기</button>
            </div>
          </div>
        )}
      </>
    );
  }

  // phase === 'active' (2027-01-01 ~ 2027-01-07 KST)
  return (
    <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-orange-500/20 border border-yellow-300/50 px-3.5 py-3 space-y-2 shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-300 text-slate-950 text-[10px] font-black">
              🌅 2027 신년 한정
            </span>
            <span className="text-[10px] font-bold text-amber-800">
              종료까지 D-{state.daysRemaining}
            </span>
          </div>
          <p className="text-xs font-black text-slate-900 mt-1">
            {state.rewardUnlocked
              ? `🎉 '${state.title}' 칭호 & 황금 프레임 해금 완료!`
              : `새해 첫 산책 1회 완료 시 0원 황금 프레임 즉시 해금!`}
          </p>
          <p className="text-[11px] text-amber-900 mt-0.5">
            {state.rewardUnlocked
              ? `신년 첫 주 ${state.completedWalkCount}회 완주 · 결과 포토카드에도 신년 황금 스탬프가 찍혀요.`
              : `50m 이상 산책 1회만 기록하면 '${state.title}' 한정 칭호가 자동 열려요.`}
          </p>
        </div>

        {state.rewardUnlocked && onEquipNewYearFrame && (
          <button
            type="button"
            onClick={onEquipNewYearFrame}
            disabled={isEquipped}
            className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-black transition flex items-center gap-1 ${
              isEquipped
                ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                : 'bg-yellow-300 text-slate-950 hover:bg-yellow-200 shadow'
            }`}
          >
            {isEquipped ? (
              <>
                <Check className="w-3 h-3" /> 장착중
              </>
            ) : (
              '프레임 장착'
            )}
          </button>
        )}
      </div>
    </div>
  );
};
