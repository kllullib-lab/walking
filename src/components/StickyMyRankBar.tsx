import React from 'react';
import { formatDistanceKm } from '../utils/koreanParticle';
import type { LeaderboardEntry } from '../types/database';

interface StickyMyRankBarProps {
  myEntry: LeaderboardEntry | null;
}

export const StickyMyRankBar: React.FC<StickyMyRankBarProps> = ({ myEntry }) => {
  if (!myEntry) return null;

  return (
    <div className="fixed bottom-[74px] inset-x-0 z-30 px-4 pointer-events-none">
      <div className="max-w-md mx-auto rounded-2xl bg-slate-900/95 backdrop-blur border border-amber-400/50 px-4 py-3 flex items-center justify-between shadow-xl pointer-events-auto">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-black tabular-nums">
            내 순위 {myEntry.rank}위
          </span>
          <div className="truncate text-sm font-bold">
            {myEntry.partner_emoji} {myEntry.partner_name}
          </div>
        </div>
        <div className="text-sm font-black text-amber-400 tabular-nums shrink-0">
          {formatDistanceKm(myEntry.total_distance_m)} km
        </div>
      </div>
    </div>
  );
};
