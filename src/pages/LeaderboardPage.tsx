import React, { useState } from 'react';
import { Flag, Trophy } from 'lucide-react';
import { formatDistanceKm } from '../utils/koreanParticle';
import {
  getEffectiveFrameClass,
  getHatBadge,
  loadEquippedCosmetics,
} from '../utils/cosmetics';
import { HallOfFameBanner } from '../components/HallOfFameBanner';
import { StickyMyRankBar } from '../components/StickyMyRankBar';
import { MonthlyThemeBanner } from '../components/MonthlyThemeBanner';
import { NewYearChallengeBanner } from '../components/NewYearChallengeBanner';
import { QuickOnboardingCard } from '../components/QuickOnboardingCard';
import { NEWYEAR_2027_FRAME_ID } from '../utils/newYearChallenge';
import {
  TrackMapLeaderboard,
  selectTrackVisibleEntries,
} from '../components/TrackMapLeaderboard';
import type {
  EquippedCosmetics,
  HallOfFameWinner,
  LeaderboardEntry,
  LeagueType,
  RegionRequest,
  Sponsor,
  WalkRecord,
} from '../types/database';

interface LeaderboardPageProps {
  selectedRegionCode: string;
  onChangeRegionCode: (code: string) => void;
  selectedLeague: LeagueType;
  onChangeLeague: (league: LeagueType) => void;
  entries: LeaderboardEntry[];
  myUserId: string;
  hallOfFame: HallOfFameWinner | null;
  sponsors: Sponsor[];
  regionRequests: RegionRequest[];
  onReportAbuse: (targetUserId: string, reason: string) => Promise<void>;
  onCheerNeighbor?: (targetUserId: string) => Promise<boolean>;
  onSubmitRegionRequest: (districtName: string, regionName: string) => Promise<void>;
  equippedCosmetics?: EquippedCosmetics;
  myLifetimeDistanceM?: number;
  myMonthlyDistanceM?: number;
  onQuickSimulateWalk?: () => void;
  myWalks?: Pick<WalkRecord, 'distance_m' | 'ended_at'>[];
  onUpdateCosmetics?: (next: EquippedCosmetics) => void;
}

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({
  selectedLeague,
  onChangeLeague,
  entries,
  myUserId,
  hallOfFame,
  onReportAbuse,
  onCheerNeighbor,
  equippedCosmetics,
  myLifetimeDistanceM,
  myMonthlyDistanceM,
  onQuickSimulateWalk,
  myWalks = [],
  onUpdateCosmetics,
}) => {
  const [reportTarget, setReportTarget] = useState<LeaderboardEntry | null>(null);
  const [reportReason, setReportReason] = useState('차량/자전거 등 비정상 속도 의심');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const myCosmetics = equippedCosmetics ?? loadEquippedCosmetics();

  const filtered = entries.filter((e) => e.league === selectedLeague);

  const ranked = [...filtered]
    .sort((a, b) => b.total_distance_m - a.total_distance_m)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const { visibleUserIds } = selectTrackVisibleEntries(ranked, myUserId);
  const myEntry = ranked.find((r) => r.user_id === myUserId) || null;


  const handleConfirmReport = async () => {
    if (!reportTarget) return;
    await onReportAbuse(reportTarget.user_id, reportReason);
    setReportTarget(null);
    setStatusNotice('신고가 접수되었습니다. 운영자가 빠르게 확인하겠습니다.');
    window.setTimeout(() => setStatusNotice(null), 2800);
  };

  const handleCheerClick = async (entry: LeaderboardEntry) => {
    if (!onCheerNeighbor) return;
    if (entry.cheered_by_me) {
      setStatusNotice(`오늘 이미 ${entry.partner_name}에게 응원 발바닥을 보냈어요 🐾`);
      window.setTimeout(() => setStatusNotice(null), 2200);
      return;
    }
    const ok = await onCheerNeighbor(entry.user_id);
    if (ok) {
      setStatusNotice(`🐾 ${entry.partner_name}에게 응원 발바닥을 보냈어요!`);
      window.setTimeout(() => setStatusNotice(null), 2200);
    }
  };

  return (
    <div className="px-4 pt-4 pb-40 max-w-md mx-auto space-y-4">
      {statusNotice && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm rounded-2xl bg-slate-900/95 border border-emerald-400/60 px-4 py-3 text-xs font-bold text-emerald-200 shadow-xl text-center"
        >
          ✅ {statusNotice}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black flex items-center gap-1.5">
            <Trophy className="w-5 h-5 text-amber-400" />
            전국 주간 산책왕
          </h1>
          <p className="text-xs text-slate-400">주간 랭킹 매주 월요일 리셋 · 누적 거리는 평생 기록</p>
        </div>
        <span className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 shrink-0">
          🇰🇷 전국 통합
        </span>
      </div>

      {/* v1.3.3 첫 방문 10초 온보딩 3스텝 카드 */}
      <div className="simple-mode-hide"><QuickOnboardingCard /></div>

      {/* 강아지 / 솜뭉치 리그 탭 */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-900 border border-slate-800">
        <button
          type="button"
          onClick={() => onChangeLeague('dog')}
          className={`py-2.5 rounded-xl text-xs font-black transition ${
            selectedLeague === 'dog' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
          }`}
        >
          🐶 강아지 리그
        </button>
        <button
          type="button"
          onClick={() => onChangeLeague('doll')}
          className={`py-2.5 rounded-xl text-xs font-black transition ${
            selectedLeague === 'doll' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
          }`}
        >
          🧸 솜뭉치(인형) 리그
        </button>
      </div>

      {/* v1.3.2 2027 신년 첫 산책 챌린지 컴팩트 배너 (12/26~1/7 자동 표시) */}
      <NewYearChallengeBanner
        walks={myWalks}
        cosmetics={myCosmetics}
        onEquipNewYearFrame={
          onUpdateCosmetics
            ? () => {
                onUpdateCosmetics({ ...myCosmetics, frame: NEWYEAR_2027_FRAME_ID });
                setStatusNotice('🌅 2027 새해 해돋이 황금 프레임이 장착되었어요!');
                window.setTimeout(() => setStatusNotice(null), 2400);
              }
            : undefined
        }
      />

      {/* v1.3 월간 랜드마크 테마 3단계 챌린지 배너 */}
      <div className="simple-mode-hide"><MonthlyThemeBanner monthlyDistanceM={myMonthlyDistanceM ?? 0} /></div>

      {/* 지난 주 명예의 전당 배너 */}
      <div className="simple-mode-hide"><HallOfFameBanner winner={hallOfFame} /></div>

      {/* v1.2 일러스트 트랙 맵 랭킹 (TOP 3 + 내 앞 1명 + 나 + 내 뒤 1명) */}
      {ranked.length > 0 && (
        <TrackMapLeaderboard
          ranked={ranked}
          myUserId={myUserId}
          myCosmetics={myCosmetics}
          myLifetimeDistanceM={myLifetimeDistanceM}
          onQuickSimulateWalk={onQuickSimulateWalk}
        />
      )}



      {/* v1.3.3 소수 참여(0~3명) 트랙 친화형 선두 유도 배지 */}
      {ranked.length <= 3 && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/35 px-3.5 py-2.5 flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-emerald-200 leading-snug">
            베타 1기 선두 자리! 지금 걸으면 바로 TOP 3에 올라가요 🐾
          </p>
          <span className="shrink-0 rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300">
            TOP 3 기회
          </span>
        </div>
      )}

      {/* 하단 상시 노출 전체 순위 리스트 ('맵 표시' 배지 연동) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-black text-slate-300">
            전체 순위 리스트 ({ranked.length}명)
          </h3>
          <span className="text-[11px] text-slate-500">1~3위 금·은·동 프레임 자동 부여</span>
        </div>

        {ranked.length === 0 ? (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-2">
            <div className="text-3xl">🐾</div>
            <p className="text-sm font-bold">이번 주 전국 1위 주인공이 되어보세요!</p>
            <p className="text-xs text-slate-400">
              산책을 완료하면 전국 주간 트랙과 월간 테마 챌린지에 바로 반영돼요.
            </p>
          </div>
        ) : (
          ranked.slice(0, 50).map((entry) => {
            const isMe = entry.user_id === myUserId;
            const onTrack = visibleUserIds.has(entry.user_id);
            const medal =
              entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `${entry.rank}`;
            const ringClass = getEffectiveFrameClass(
              entry.rank,
              isMe ? myCosmetics.frame : entry.equipped_frame
            );
            const hat = getHatBadge(isMe ? myCosmetics.hat : entry.equipped_hat);

            return (
              <div
                key={`${entry.user_id}-${entry.league}`}
                className={`rounded-2xl p-3.5 border flex items-center justify-between gap-2 ${
                  isMe
                    ? 'bg-amber-400/10 border-amber-400/60'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 text-center font-black text-base shrink-0">{medal}</div>
                  <div className={`relative w-9 h-9 rounded-full bg-slate-950 flex items-center justify-center text-lg shrink-0 ${ringClass}`}>
                    {entry.partner_emoji}
                    {hat && <span className="absolute -top-2 -right-1 text-[11px]">{hat}</span>}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate flex items-center gap-1.5">
                      <span>{entry.partner_name}</span>
                      {onTrack && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold shrink-0">
                          맵 표시
                        </span>
                      )}
                      {entry.consecutive_wins >= 2 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold shrink-0">
                          👑{entry.consecutive_wins}연속
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {entry.nickname} · 주간 {entry.walk_count}회
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-sm font-black text-amber-400 tabular-nums">
                      {formatDistanceKm(entry.total_distance_m)}km
                    </div>
                  </div>
                  {!isMe && onCheerNeighbor && (
                    <button
                      type="button"
                      onClick={() => void handleCheerClick(entry)}
                      aria-label={`${entry.partner_name} 응원 발바닥 보내기`}
                      className={`px-2 py-1 rounded-xl border text-[11px] font-black transition flex items-center gap-1 ${
                        entry.cheered_by_me
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
                      }`}
                    >
                      <span>🐾</span>
                      <span className="tabular-nums">{entry.cheer_count ?? 0}</span>
                    </button>
                  )}
                  {isMe && (entry.cheer_count ?? 0) > 0 && (
                    <span className="px-2 py-1 rounded-xl bg-amber-400/10 border border-amber-400/30 text-[11px] font-bold text-amber-300 tabular-nums">
                      🐾 {entry.cheer_count}
                    </span>
                  )}
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => setReportTarget(entry)}
                      className="p-1.5 text-slate-600 hover:text-rose-400"
                      aria-label="이상 기록 신고"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>



      {/* 51위 이하 포함 내 순위 하단 고정 바 */}
      <StickyMyRankBar myEntry={myEntry} />

      {/* 어뷰징 신고 모달 */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <h3 className="text-base font-black">이상 산책 기록 신고</h3>
            <p className="text-xs text-slate-400">
              대상: <strong>{reportTarget.partner_name}</strong> ({reportTarget.nickname})
            </p>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              rows={3}
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmReport()}
                className="py-2.5 rounded-xl bg-rose-600 text-white text-xs font-black"
              >
                신고 접수
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
