import React, { useEffect, useRef } from 'react';
import { Trophy, Flame } from 'lucide-react';
import type { LeaderboardEntry } from '../types/database';

interface LiveRankOvertakeCardProps {
  currentWalkDistanceM: number;
  myBaseWeeklyDistanceM: number;
  leaderboard: LeaderboardEntry[];
  myUserId: string;
}

export const LiveRankOvertakeCard: React.FC<LiveRankOvertakeCardProps> = ({
  currentWalkDistanceM,
  myBaseWeeklyDistanceM,
  leaderboard,
  myUserId,
}) => {
  const prevRankRef = useRef<number | null>(null);
  const myProjectedTotalM = myBaseWeeklyDistanceM + currentWalkDistanceM;

  const others = leaderboard
    .filter((entry) => entry.user_id !== myUserId)
    .sort((a, b) => b.total_distance_m - a.total_distance_m);

  const aheadEntries = others.filter((e) => e.total_distance_m > myProjectedTotalM);
  const projectedRank = aheadEntries.length + 1;
  const targetAhead = aheadEntries.length > 0 ? aheadEntries[aheadEntries.length - 1] : null;
  const remainingM = targetAhead ? Math.max(0, targetAhead.total_distance_m - myProjectedTotalM) : 0;

  // 순위 상승 순간 진동 피드백
  useEffect(() => {
    if (prevRankRef.current !== null && projectedRank < prevRankRef.current) {
      if ('vibrate' in navigator) {
        navigator.vibrate([80, 40, 140]);
      }
    }
    prevRankRef.current = projectedRank;
  }, [projectedRank]);

  if (!targetAhead) {
    return (
      <div className="w-full rounded-2xl bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border border-amber-400/40 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-amber-300 text-sm">현재 예상 1위! 산책왕 독주 중 👑</span>
          </div>
          <span className="text-xs text-amber-200/80">
            누적 {(myProjectedTotalM / 1000).toFixed(2)}km
          </span>
        </div>
      </div>
    );
  }

  const gapBase = Math.max(remainingM + currentWalkDistanceM, 500);
  const progressPct = Math.min(100, Math.max(6, Math.round(((gapBase - remainingM) / gapBase) * 100)));

  return (
    <div className="w-full rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
          <Flame className="w-4 h-4 text-amber-400" />
          현재 예상 {projectedRank}위
        </span>
        <span className="text-slate-300">
          {projectedRank - 1}위 <strong>{targetAhead.partner_name}</strong>까지{' '}
          <strong className="text-amber-400">{remainingM.toLocaleString()}m</strong> 남음
        </span>
      </div>
      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
