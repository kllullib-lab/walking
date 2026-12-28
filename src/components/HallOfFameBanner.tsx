import React, { useState } from 'react';
import { Crown, Share2, Check } from 'lucide-react';
import { formatDistanceKm } from '../utils/koreanParticle';
import { shareOrDownloadHallOfFameCard } from '../utils/hallOfFameCard';
import type { HallOfFameWinner } from '../types/database';

interface HallOfFameBannerProps {
  winner: HallOfFameWinner | null;
}

export const HallOfFameBanner: React.FC<HallOfFameBannerProps> = ({ winner }) => {
  const [sharing, setSharing] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'done'>('idle');

  if (!winner) return null;

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      await shareOrDownloadHallOfFameCard(winner);
      setSharedStatus('done');
      setTimeout(() => setSharedStatus('idle'), 2200);
    } catch {
      // Canvas unavailable in restricted webview
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-orange-500/20 border border-amber-400/40 p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
          <Crown className="w-5 h-5 text-amber-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
            <span>{winner.week_label} 전국 1위</span>
            {winner.consecutive_wins >= 2 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                {winner.consecutive_wins}주 연속 왕관
              </span>
            )}
          </div>
          <div className="text-sm font-black truncate mt-0.5">
            {winner.partner_emoji} {winner.partner_name}{' '}
            <span className="text-xs font-normal text-slate-300">({winner.nickname})</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <div className="text-sm font-black text-amber-400 tabular-nums">
            {formatDistanceKm(winner.total_distance_m)}km
          </div>
        </div>
        <button
          type="button"
          onClick={handleShare}
          disabled={sharing}
          aria-label="주간 1위 명예의 전당 포토카드 공유"
          className="w-8 h-8 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/40 flex items-center justify-center text-amber-200 transition active:scale-95 disabled:opacity-50"
          title="1위 트로피 포토카드 저장·공유"
        >
          {sharedStatus === 'done' ? (
            <Check className="w-4 h-4 text-emerald-300" />
          ) : (
            <Share2 className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
};
