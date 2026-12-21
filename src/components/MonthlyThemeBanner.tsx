import React from 'react';
import { Sparkles } from 'lucide-react';
import { formatDistanceKm } from '../utils/koreanParticle';
import { computeMonthlyThemeProgress } from '../utils/monthlyTheme';

interface MonthlyThemeBannerProps {
  monthlyDistanceM: number;
  compact?: boolean;
}

export const MonthlyThemeBanner: React.FC<MonthlyThemeBannerProps> = ({
  monthlyDistanceM,
  compact = false,
}) => {
  const progress = computeMonthlyThemeProgress(monthlyDistanceM);
  const { theme, nextTheme, stagesWithStatus, nextStage, remainingToNextM, isCompleted } = progress;

  return (
    <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/60 border border-indigo-400/30 p-4 space-y-3 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-[10px] font-black text-indigo-200">
              <Sparkles className="w-3 h-3 text-amber-300" />
              {theme.month}월 전국 테마 챌린지
            </span>
            <span className="text-[10px] text-slate-400 font-semibold">
              {theme.landmarkFact}
            </span>
          </div>
          <h2 className="text-base font-black text-white mt-1.5 flex items-center gap-1.5">
            <span className="text-xl">{theme.emoji}</span>
            <span className="truncate">{theme.title}</span>
          </h2>
          {!compact && (
            <p className="text-xs text-slate-400 mt-0.5 break-keep">{theme.subtitle}</p>
          )}
        </div>

        <div className="text-right shrink-0">
          <div className="text-sm font-black text-amber-400 tabular-nums">
            {formatDistanceKm(progress.monthlyDistanceM)}km
          </div>
          <div className="text-[10px] text-slate-500 tabular-nums">
            / {formatDistanceKm(progress.maxTargetM)}km
          </div>
        </div>
      </div>

      {/* 3단계 프로그레스 바 */}
      <div className="space-y-2">
        <div className="h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 transition-all duration-500"
            style={{ width: `${Math.max(progress.progressPercent, progress.monthlyDistanceM > 0 ? 4 : 0)}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {stagesWithStatus.map((stage) => (
            <div
              key={stage.tier}
              className={`rounded-xl px-2 py-1.5 border text-center transition ${
                stage.achieved
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-950/80 border-slate-800 text-slate-400'
              }`}
            >
              <div className="text-xs font-black">
                {stage.badge} {stage.label}
              </div>
              <div className="text-[10px] tabular-nums mt-0.5">
                {formatDistanceKm(stage.targetM)}km {stage.achieved ? '달성!' : ''}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 하단 안내 및 다음 달 예고 */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-[11px]">
        <span className={isCompleted ? 'text-emerald-300 font-bold' : 'text-amber-200/90 font-semibold'}>
          {isCompleted
            ? `🎉 ${theme.month}월 테마 3단계 골드 완주 달성!`
            : nextStage
            ? `${nextStage.badge} ${nextStage.label}까지 ${formatDistanceKm(remainingToNextM)}km 남았어요`
            : ''}
        </span>
        <span className="text-[10px] text-slate-500 shrink-0">
          다음 달: {nextTheme.emoji} {nextTheme.month}월 {nextTheme.shortTitle}
        </span>
      </div>
    </div>
  );
};
