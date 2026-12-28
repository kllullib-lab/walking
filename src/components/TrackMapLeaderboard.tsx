import React, { useMemo } from 'react';
import { Footprints } from 'lucide-react';
import type { EquippedCosmetics, LeaderboardEntry } from '../types/database';
import {
  getEffectiveFrameClass,
  getEffectiveTrailFx,
  getHatBadge,
  getRankBadgeText,
} from '../utils/cosmetics';
import { formatDistanceKm } from '../utils/koreanParticle';
import { getCurrentMonthlyTheme } from '../utils/monthlyTheme';
import { selectTrackVisibleEntries } from '../utils/trackSelection';
import {
  TRACK_SVG_PATH,
  TRACK_VIEWBOX_HEIGHT,
  TRACK_VIEWBOX_WIDTH,
  computeTrackLayout,
  getTrailSteps,
} from '../utils/trackLayout';

export const DEFAULT_WEEKLY_TRACK_GOAL_M = 25000; // 전국 월간 테마 완주 기준 (25km)
export { selectTrackVisibleEntries };

interface TrackMapLeaderboardProps {
  ranked: LeaderboardEntry[];
  myUserId: string;
  myCosmetics: EquippedCosmetics;
  goalDistanceM?: number;
  myLifetimeDistanceM?: number;
  onQuickSimulateWalk?: () => void;
}

export const TrackMapLeaderboard: React.FC<TrackMapLeaderboardProps> = ({
  ranked,
  myUserId,
  myCosmetics,
  goalDistanceM = DEFAULT_WEEKLY_TRACK_GOAL_M,
  myLifetimeDistanceM,
  onQuickSimulateWalk,
}) => {
  const theme = useMemo(() => getCurrentMonthlyTheme(), []);
  const [bronzeStage, silverStage, goldStage] = theme.stages;

  const { visibleEntries } = useMemo(
    () => selectTrackVisibleEntries(ranked, myUserId),
    [ranked, myUserId]
  );

  const runnerLayouts = useMemo(
    () => computeTrackLayout(visibleEntries, myUserId, goalDistanceM),
    [visibleEntries, myUserId, goalDistanceM]
  );

  const myEntry = ranked.find((r) => r.user_id === myUserId) || null;
  const aheadEntry =
    myEntry && myEntry.rank > 1 ? ranked.find((r) => r.rank === myEntry.rank - 1) || null : null;
  const gapToAheadM =
    myEntry && aheadEntry ? Math.max(0, aheadEntry.total_distance_m - myEntry.total_distance_m) : 0;
  const myEffectiveLifetimeM = Math.max(myLifetimeDistanceM ?? 0, myEntry?.total_distance_m ?? 0);
  const myTrail = myEntry ? getEffectiveTrailFx(myCosmetics.trail, myEffectiveLifetimeM) : null;

  return (
    <div className="rounded-3xl bg-gradient-to-b from-emerald-950/80 via-slate-900 to-slate-950 border border-emerald-500/30 p-4 space-y-3 overflow-hidden">
      {/* 헤더 */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            🗺️ 가상 일러스트 트랙 · 실제 위치 미노출
          </span>
          <h2 className="text-sm font-black text-white mt-1.5">
            {theme.emoji} {theme.month}월 전국 트랙 · {theme.shortTitle} ({(goalDistanceM / 1000).toFixed(0)}km)
          </h2>
          <p className="text-[11px] text-slate-400">
            TOP 3 + 내 앞·뒤 라이벌 + 나 자동 간격 분산 ({visibleEntries.length}명 노출)
          </p>
        </div>

        {onQuickSimulateWalk && (
          <button
            type="button"
            onClick={onQuickSimulateWalk}
            className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black flex items-center gap-1 shadow"
          >
            <Footprints className="w-3.5 h-3.5" />
            +1.5km 체험
          </button>
        )}
      </div>

      {/* 세로 확장형(400px) 3단 S자 SVG 트랙 영역 */}
      <div className="relative h-[400px] w-full rounded-2xl bg-slate-950/75 border border-slate-800/90 overflow-hidden">
        <svg
          viewBox={`0 0 ${TRACK_VIEWBOX_WIDTH} ${TRACK_VIEWBOX_HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="walkkingTrackRoad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="50%" stopColor="#1e3a5f" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>

          {/* 배경 테마 풍경 일러스트 장식 */}
          <ellipse cx="185" cy="240" rx="84" ry="34" fill="#0c4a6e" fillOpacity="0.28" />
          <ellipse cx="155" cy="112" rx="64" ry="24" fill="#064e3b" fillOpacity="0.25" />
          <circle cx="48" cy="276" r="18" fill="#065f46" fillOpacity="0.28" />
          <circle cx="316" cy="176" r="20" fill="#065f46" fillOpacity="0.26" />
          <circle cx="96" cy="54" r="14" fill="#065f46" fillOpacity="0.24" />
          <circle cx="292" cy="346" r="15" fill="#065f46" fillOpacity="0.22" />

          {/* 트랙 외곽 그림자 테두리 */}
          <path
            d={TRACK_SVG_PATH}
            fill="none"
            stroke="#020617"
            strokeOpacity="0.8"
            strokeWidth="30"
            strokeLinecap="round"
          />
          {/* 트랙 본 도로 */}
          <path
            d={TRACK_SVG_PATH}
            fill="none"
            stroke="url(#walkkingTrackRoad)"
            strokeWidth="24"
            strokeLinecap="round"
          />
          {/* 트랙 중앙 점선 */}
          <path
            d={TRACK_SVG_PATH}
            fill="none"
            stroke="#34d399"
            strokeOpacity="0.6"
            strokeWidth="3"
            strokeDasharray="8 8"
            strokeLinecap="round"
          />

          {/* 충돌 회피로 분산된 캐릭터의 트랙 기준점 미세 연결선 */}
          {runnerLayouts.map((item) =>
            item.dispersionPx > 14 ? (
              <g key={`anchor-${item.entry.user_id}`}>
                <line
                  x1={item.baseX}
                  y1={item.baseY}
                  x2={item.x}
                  y2={item.y}
                  stroke={item.isMe ? '#fbbf24' : '#64748b'}
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={item.baseX}
                  cy={item.baseY}
                  r="3.2"
                  fill={item.isMe ? '#fbbf24' : '#34d399'}
                  fillOpacity="0.85"
                />
              </g>
            ) : null
          )}
        </svg>

        {/* 이달의 전국 테마 랜드마크 라벨 (0km · 브론즈 5km · 실버 15km · 골드 25km) */}
        <div className="absolute left-2.5 bottom-2 text-[10px] font-bold text-slate-300 bg-slate-950/85 px-2 py-0.5 rounded-full border border-slate-700/80 shadow-sm z-10">
          🏁 출발 · 0km
        </div>
        <div className="absolute right-2.5 bottom-[17%] text-[10px] font-semibold text-orange-200/95 bg-slate-950/80 px-2 py-0.5 rounded-full border border-orange-400/35 shadow-sm z-10">
          {bronzeStage.badge} {bronzeStage.label} ({bronzeStage.targetM / 1000}km)
        </div>
        <div className="absolute left-2.5 top-[41%] text-[10px] font-semibold text-slate-200 bg-slate-950/80 px-2 py-0.5 rounded-full border border-slate-400/35 shadow-sm z-10">
          {silverStage.badge} {silverStage.label} ({silverStage.targetM / 1000}km)
        </div>
        <div className="absolute right-2.5 top-2 text-[10px] font-bold text-amber-200 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-400/45 shadow-sm z-10">
          {theme.emoji} {theme.shortTitle} · {goldStage.label} ({goldStage.targetM / 1000}km)
        </div>

        {/* 발자국 3~4스텝 잔상 트레일 레이어 (아바타 아래, 도로 위) */}
        {runnerLayouts.map((layout) => {
          const { entry, isMe, progressT, x, y, baseX, baseY } = layout;
          const trailDistanceM = isMe
            ? myEffectiveLifetimeM
            : (entry.lifetime_distance_m ?? entry.total_distance_m);
          const trailInfo = getEffectiveTrailFx(
            isMe ? myCosmetics.trail : entry.equipped_trail,
            trailDistanceM
          );
          if (!trailInfo.fx) return null;

          const steps = getTrailSteps(progressT, {
            stepCount: isMe ? 4 : 3,
            offsetX: x - baseX,
            offsetY: y - baseY,
          });

          return (
            <React.Fragment key={`trail-${entry.user_id}`}>
              {steps.map((step) => (
                <span
                  key={`trail-${entry.user_id}-${step.stepIndex}`}
                  aria-hidden="true"
                  title={trailInfo.label}
                  style={{
                    left: `${step.xPct}%`,
                    top: `${step.yPct}%`,
                    fontSize: `${step.sizePx}px`,
                    opacity: isMe ? step.opacity : Number((step.opacity * 0.82).toFixed(2)),
                    zIndex: isMe ? 31 - step.stepIndex : 16 - step.stepIndex,
                    animationDelay: `${step.delayMs}ms`,
                  }}
                  className={`absolute pointer-events-none select-none leading-none animate-walkking-trail ${trailInfo.glowClass}`}
                >
                  {trailInfo.fx}
                </span>
              ))}
            </React.Fragment>
          );
        })}

        {/* 트랙 위 아바타 말 (TOP 3 + 내 앞·뒤 + 나 — 자동 충돌 회피 분산 배치) */}
        {runnerLayouts.map(({ entry, isMe, xPct, yPct }) => {
          const frameId = isMe ? myCosmetics.frame : entry.equipped_frame || 'auto';
          const hatBadge = getHatBadge(isMe ? myCosmetics.hat : entry.equipped_hat);
          const ringClass = getEffectiveFrameClass(entry.rank, frameId);

          return (
            <div
              key={entry.user_id}
              style={{
                left: `${xPct}%`,
                top: `${yPct}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: isMe ? 40 : 25 - Math.min(entry.rank, 20),
              }}
              className="absolute flex flex-col items-center transition-all duration-700"
            >
              <div className={`relative flex items-center justify-center ${isMe ? 'animate-walkking-bob' : ''}`}>
                {/* 내 캐릭터 강조 포커스 링 */}
                {isMe && (
                  <span
                    aria-hidden="true"
                    className="absolute -inset-1.5 rounded-full border-2 border-amber-300/75 bg-amber-400/10 animate-pulse pointer-events-none"
                  />
                )}

                {hatBadge && (
                  <span className="absolute -top-3 right-0 text-sm pointer-events-none select-none z-10 drop-shadow">
                    {hatBadge}
                  </span>
                )}
                <div
                  className={`rounded-full bg-slate-900/95 flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.75)] ${ringClass} ${
                    isMe ? 'w-12 h-12 text-2xl' : 'w-10 h-10 text-xl'
                  }`}
                >
                  {entry.partner_emoji}
                </div>
                <span
                  className={`absolute -bottom-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full text-[10px] font-black flex items-center justify-center border-2 border-slate-950 shadow ${
                    entry.rank === 1
                      ? 'bg-amber-400 text-slate-950'
                      : isMe
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-white'
                  }`}
                >
                  {getRankBadgeText(entry.rank)}
                </span>
              </div>

              {/* 닉네임 + 거리 가독성 필 */}
              <div
                className={`mt-1.5 px-2 py-0.5 rounded-full text-[10px] leading-tight font-bold whitespace-nowrap border flex items-center gap-1 shadow-md ${
                  isMe
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-950/95 text-slate-100 border-slate-600/90'
                }`}
              >
                <span className="max-w-[60px] truncate">
                  {isMe ? `나 · ${entry.partner_name}` : entry.partner_name}
                </span>
                <span
                  className={`text-[9px] font-extrabold ${
                    isMe ? 'text-slate-900/80' : 'text-emerald-300'
                  }`}
                >
                  {formatDistanceKm(entry.total_distance_m)}km
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 내 추월 브리핑 + 현재 레벨 발자국 스트립 */}
      {myEntry && (
        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="text-slate-300">
              현재 <strong className="text-amber-300">{myEntry.rank}위</strong> ({formatDistanceKm(myEntry.total_distance_m)}km)
            </div>
            <div className="text-right text-[11px] font-bold text-emerald-300">
              {myEntry.rank === 1
                ? '👑 이번 주 전국 1위 수성 중!'
                : aheadEntry
                ? `${aheadEntry.rank}위 ${aheadEntry.partner_name}까지 ${formatDistanceKm(gapToAheadM)}km`
                : '첫 산책 기록을 쌓아보세요!'}
            </div>
          </div>
          {myTrail && (
            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/80 text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className={myTrail.glowClass}>{myTrail.fx}</span>
                <span>내 발자국: <strong className="text-slate-200">{myTrail.label}</strong></span>
              </span>
              <span className="text-[10px] text-emerald-300/90">
                {myTrail.isLevelAuto ? '레벨업 시 자동 진화' : '상점 이펙트 장착중'}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
