import React from 'react';
import { Footprints } from 'lucide-react';
import type { EquippedCosmetics, LeaderboardEntry } from '../types/database';
import {
  getEffectiveFrameClass,
  getEffectiveTrailFx,
  getHatBadge,
  getRankBadgeText,
} from '../utils/cosmetics';
import { formatDistanceKm } from '../utils/koreanParticle';

export const DEFAULT_WEEKLY_TRACK_GOAL_M = 20000; // 일산 호수공원 한 바퀴 (20km)

import { selectTrackVisibleEntries } from '../utils/trackSelection';
export { selectTrackVisibleEntries };

/**
 * 0 ~ goalDistanceM 구간을 가상 S자 호수공원 트랙의 (x%, y%) 좌표로 보간
 * 실제 지도/GPS 좌표 미사용 (Zero Location Leak 100%)
 */
function getTrackPercentPoint(distanceM: number, goalDistanceM: number): { xPct: number; yPct: number } {
  const t = Math.min(1, Math.max(0.03, distanceM / Math.max(1000, goalDistanceM)));
  const waypoints: Array<[number, number]> = [
    [14, 86],
    [42, 82],
    [76, 72],
    [82, 54],
    [52, 46],
    [22, 38],
    [26, 22],
    [58, 17],
    [84, 15],
  ];
  const segCount = waypoints.length - 1;
  const scaled = t * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const [x1, y1] = waypoints[idx];
  const [x2, y2] = waypoints[idx + 1];
  return {
    xPct: x1 + (x2 - x1) * localT,
    yPct: y1 + (y2 - y1) * localT,
  };
}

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
  const { visibleEntries } = selectTrackVisibleEntries(ranked, myUserId);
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
            이번 주 일산 호수공원 한 바퀴 ({(goalDistanceM / 1000).toFixed(0)}km)
          </h2>
          <p className="text-[11px] text-slate-400">
            TOP 3 + 내 앞·뒤 라이벌 + 나만 깔끔하게 표시 ({visibleEntries.length}명 노출)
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

      {/* S자 SVG 공원 트랙 영역 */}
      <div className="relative h-64 w-full rounded-2xl bg-slate-950/70 border border-slate-800/80 overflow-hidden">
        <svg
          viewBox="0 0 320 265"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          {/* 호수 & 공원 장식 */}
          <ellipse cx="168" cy="145" rx="68" ry="30" fill="#0c4a6e" fillOpacity="0.35" />
          <circle cx="48" cy="182" r="14" fill="#065f46" fillOpacity="0.35" />
          <circle cx="272" cy="196" r="16" fill="#065f46" fillOpacity="0.35" />
          <circle cx="96" cy="54" r="12" fill="#065f46" fillOpacity="0.3" />

          {/* 트랙 외곽 도로 */}
          <path
            d="M 45 228 C 145 220, 265 196, 262 142 C 258 106, 80 120, 74 78 C 70 45, 195 44, 270 40"
            fill="none"
            stroke="#1e293b"
            strokeWidth="22"
            strokeLinecap="round"
          />
          {/* 트랙 중앙 점선 */}
          <path
            d="M 45 228 C 145 220, 265 196, 262 142 C 258 106, 80 120, 74 78 C 70 45, 195 44, 270 40"
            fill="none"
            stroke="#34d399"
            strokeOpacity="0.55"
            strokeWidth="3"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />
        </svg>

        {/* 랜드마크 라벨 */}
        <div className="absolute left-2.5 bottom-2 text-[10px] font-bold text-slate-400 bg-slate-950/80 px-2 py-0.5 rounded-full border border-slate-800">
          🏁 출발 · 장항2동 (0km)
        </div>
        <div className="absolute left-1/2 -translate-x-1/2 top-[44%] text-[10px] font-semibold text-emerald-300/80 bg-slate-950/75 px-2 py-0.5 rounded-full border border-emerald-500/20">
          🌳 정발산 공원 (10km)
        </div>
        <div className="absolute right-2.5 top-2 text-[10px] font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-400/30">
          ⛲ 노래하는 분수대 (20km)
        </div>

        {/* 트랙 위 아바타 말 (TOP 3 + 내 앞·뒤 + 나) */}
        {visibleEntries.map((entry, idx) => {
          const isMe = entry.user_id === myUserId;
          const pt = getTrackPercentPoint(entry.total_distance_m, goalDistanceM);
          const frameId = isMe ? myCosmetics.frame : entry.equipped_frame || 'auto';
          const trailDistanceM = isMe
            ? myEffectiveLifetimeM
            : (entry.lifetime_distance_m ?? entry.total_distance_m);
          const trailInfo = getEffectiveTrailFx(
            isMe ? myCosmetics.trail : entry.equipped_trail,
            trailDistanceM
          );
          const hatBadge = getHatBadge(isMe ? myCosmetics.hat : entry.equipped_hat);
          const ringClass = getEffectiveFrameClass(entry.rank, frameId);
          // 인접 거리 겹침 완화용 미세 수직 오프셋
          const microOffsetY = isMe ? -4 : (idx % 2 === 0 ? -2 : 4);

          return (
            <div
              key={entry.user_id}
              style={{
                left: `${pt.xPct}%`,
                top: `${pt.yPct}%`,
                transform: `translate(-50%, calc(-50% + ${microOffsetY}px))`,
                zIndex: isMe ? 30 : 20 - entry.rank,
              }}
              className="absolute flex flex-col items-center transition-all duration-700"
            >
              <div className={`relative flex items-center justify-center ${isMe ? 'animate-walkking-bob' : ''}`}>
                {trailInfo.fx && (
                  <span
                    className={`absolute -left-3.5 bottom-0 text-xs pointer-events-none select-none ${trailInfo.glowClass}`}
                    title={trailInfo.label}
                  >
                    {trailInfo.fx}
                  </span>
                )}
                {hatBadge && (
                  <span className="absolute -top-2.5 right-0 text-xs pointer-events-none select-none z-10">
                    {hatBadge}
                  </span>
                )}
                <div
                  className={`rounded-full bg-slate-900 flex items-center justify-center ${ringClass} ${
                    isMe ? 'w-12 h-12 text-2xl' : 'w-9 h-9 text-lg'
                  }`}
                >
                  {entry.partner_emoji}
                </div>
                <span
                  className={`absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black flex items-center justify-center border border-slate-950 ${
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

              <span
                className={`mt-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap border max-w-[76px] truncate ${
                  isMe
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                    : 'bg-slate-950/90 text-slate-200 border-slate-700'
                }`}
              >
                {isMe ? `나 · ${entry.partner_name}` : entry.partner_name}
              </span>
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
                ? '👑 이번 주 우리 동네 1위 수성 중!'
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
