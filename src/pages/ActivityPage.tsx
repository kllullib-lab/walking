import React, { useState } from 'react';
import { Plus, Settings, Trash2, Calendar, Award, MessageSquarePlus, ExternalLink } from 'lucide-react';
import { WALKKING_LEVELS, getLevelByDistanceM } from '../utils/levelSystem';
import { buildWeeklyStampBoard } from '../utils/stampSystem';
import { formatDistanceKm, formatDuration } from '../utils/koreanParticle';
import { computeMonthlyWalkDistanceM } from '../utils/monthlyTheme';
import { MonthlyThemeBanner } from '../components/MonthlyThemeBanner';
import { getFeedbackFormUrl } from '../utils/feedback';
import type { Partner, Profile, WalkRecord } from '../types/database';

interface ActivityPageProps {
  profile: Profile;
  partners: Partner[];
  walks: WalkRecord[];
  onDeleteWalk: (walkId: string) => Promise<void>;
  onOpenPartnerModal: () => void;
  onOpenSettings: () => void;
}

export const ActivityPage: React.FC<ActivityPageProps> = ({
  profile,
  partners,
  walks,
  onDeleteWalk,
  onOpenPartnerModal,
  onOpenSettings,
}) => {
  const totalDistanceM = walks.reduce((acc, w) => acc + w.distance_m, 0);
  const monthlyDistanceM = computeMonthlyWalkDistanceM(walks);
  const totalDurationSec = walks.reduce((acc, w) => acc + w.duration_sec, 0);
  const levelInfo = getLevelByDistanceM(totalDistanceM);
  const stampBoard = buildWeeklyStampBoard(walks);
  const feedbackFormUrl = getFeedbackFormUrl();
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  // 파트너별 개별 누적 거리 & 계급 계산 (주 파트너 + 동반 파트너 co_partner_ids 합산)
  const partnerStats = partners.map((p) => {
    const joinedWalks = walks.filter(
      (w) => w.partner_id === p.id || (w.co_partner_ids && w.co_partner_ids.includes(p.id))
    );
    const distM = joinedWalks.reduce((sum, w) => sum + w.distance_m, 0);
    const lvl = getLevelByDistanceM(distM);
    return {
      partner: p,
      walkCount: joinedWalks.length,
      distanceM: distM,
      level: lvl.current,
    };
  });

  return (
    <div className="px-4 pt-4 pb-28 max-w-md mx-auto space-y-4">
      {/* 상단 프로필 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black">{profile.nickname}님의 활동</h1>
          <p className="text-xs text-slate-400">🏆 전국 산책왕 · 누적 산책거리는 평생 기록</p>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
          aria-label="설정 열기"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* v1.3 이번 달 테마 3단계 챌린지 요약 */}
      <MonthlyThemeBanner monthlyDistanceM={monthlyDistanceM} compact />

      {/* 산책왕 오리지널 6단계 계급 카드 (영구 누적, 리셋 없음) */}
      <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5">
        <div className="flex items-center justify-between mb-2">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-black px-2.5 py-1 rounded-full border ${levelInfo.current.pillClass}`}
          >
            <span>Lv.{levelInfo.current.lv}</span>
            <span>
              {levelInfo.current.emoji} {levelInfo.current.name}
            </span>
          </span>
          <span className="text-xs text-slate-400">
            {levelInfo.next
              ? `${levelInfo.next.name}까지 ${levelInfo.remainingKm}km`
              : '최고 계급 달성!'}
          </span>
        </div>
        <div className="text-4xl font-black tabular-nums mb-3">
          {formatDistanceKm(totalDistanceM)} <span className="text-base text-slate-400">km 누적</span>
        </div>
        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full ${levelInfo.current.bgClass} transition-all`}
            style={{ width: `${levelInfo.progressPercent}%` }}
          />
        </div>

        {/* v1.2.2 레벨 연동 자동 발자국 업그레이드 트랙 */}
        <div className="mt-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/90 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-200">
              <span className={levelInfo.current.trailGlowClass}>{levelInfo.current.trailIcon}</span>{' '}
              현재 발자국: <strong className={levelInfo.current.textClass}>{levelInfo.current.trailName}</strong>
            </span>
            <span className="text-[10px] text-slate-400">
              {levelInfo.next
                ? `다음: ${levelInfo.next.trailIcon} ${levelInfo.next.trailName}`
                : '최고 발자국 달성!'}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1">
            {WALKKING_LEVELS.map((lvl) => {
              const unlocked = levelInfo.current.lv >= lvl.lv;
              const isCurrent = levelInfo.current.lv === lvl.lv;
              return (
                <div
                  key={lvl.id}
                  className={`rounded-lg py-1 text-center border ${
                    isCurrent
                      ? 'bg-emerald-500/20 border-emerald-400 text-white'
                      : unlocked
                      ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                      : 'bg-slate-900/60 border-slate-800/60 text-slate-600 opacity-55'
                  }`}
                >
                  <div className={`text-xs ${unlocked ? lvl.trailGlowClass : ''}`}>{lvl.trailIcon}</div>
                  <div className="text-[9px] font-bold">Lv.{lvl.lv}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-800 text-center">
          <div>
            <div className="text-xs text-slate-400">총 산책 횟수</div>
            <div className="text-lg font-bold">{walks.length}회</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">총 산책 시간</div>
            <div className="text-lg font-bold tabular-nums">{formatDuration(totalDurationSec)}</div>
          </div>
        </div>
      </div>

      {/* v1.2 이번 주 7칸 완주 도장판 (월~일 · 추가 DB 0원) */}
      <div className="rounded-3xl bg-slate-900 border border-emerald-500/30 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black flex items-center gap-1.5 text-white">
              <Award className="w-4 h-4 text-emerald-400" />
              이번 주 산책 완주 도장판
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {stampBoard.cloverRewardUnlocked
                ? '🎉 주 5회 달성! 「🍀 동네 클로버 화관 프레임」 무료 해금 완료'
                : `앞으로 ${stampBoard.remainingForReward}일 더 도장을 찍으면 🍀 클로버 프레임 무료 해금!`}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black">
            {stampBoard.completedDays}/7일
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {stampBoard.days.map((slot) => (
            <div
              key={slot.dayIndex}
              className={`rounded-2xl py-2.5 px-1 flex flex-col items-center justify-center border text-center ${
                slot.done
                  ? 'bg-rose-500/15 border-rose-400/60 text-rose-200'
                  : 'bg-slate-950 border-slate-800 text-slate-500'
              }`}
            >
              <span className="text-[10px] font-bold">{slot.label}</span>
              <span className="text-lg mt-1 leading-none">{slot.done ? '🐾' : '○'}</span>
              <span className="text-[9px] mt-1 font-bold">
                {slot.done ? `${formatDistanceKm(slot.distanceM)}k` : '-'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 내 파트너(강아지·솜뭉치) 개별 누적 거리 & 계급 */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">내 산책 파트너 ({partners.length})</h2>
          <button
            type="button"
            onClick={onOpenPartnerModal}
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-400"
          >
            <Plus className="w-4 h-4" />
            추가/관리
          </button>
        </div>
        <div className="space-y-2">
          {partnerStats.map(({ partner, walkCount, distanceM, level }) => (
            <div
              key={partner.id}
              className="px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold flex items-center gap-1.5">
                  <span>{partner.emoji}</span>
                  <span>{partner.name}</span>
                  <span className="text-[11px] font-normal text-slate-500">({partner.breed})</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Lv.{level.lv} {level.emoji} {level.name} · {walkCount}회 함께 산책
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-black text-amber-400 tabular-nums">
                  {formatDistanceKm(distanceM)}km
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 최근 산책 기록 리스트 + 삭제 */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-slate-300 flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-amber-400" />
          최근 산책 기록
        </h2>
        {walks.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-6 text-center text-xs text-slate-500">
            아직 기록된 산책이 없어요. 첫 산책을 시작해 보세요!
          </div>
        ) : (
          walks.map((w) => {
            const partnerTitle =
              w.co_partner_names && w.co_partner_names.length > 0
                ? w.co_partner_names.join(' & ')
                : w.partner_name || '파트너';
            return (
              <div
                key={w.id}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-bold flex items-center gap-1.5 flex-wrap">
                    <span>
                      {w.partner_emoji || (w.league === 'doll' ? '🧸' : '🐶')} {partnerTitle}
                    </span>
                    <span className="text-amber-400">· {formatDistanceKm(w.distance_m)}km</span>
                    {w.co_partner_ids && w.co_partner_ids.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold">
                        {w.co_partner_ids.length + 1}마리 동시적립
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {new Date(w.created_at).toLocaleDateString('ko-KR')} · {formatDuration(w.duration_sec)} ·{' '}
                    {w.avg_speed_kmh.toFixed(1)}km/h
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('이 산책 기록을 삭제할까요? (주간 랭킹에서도 제외됩니다)')) {
                      void onDeleteWalk(w.id);
                    }
                  }}
                  className="p-2 text-slate-500 hover:text-rose-400"
                  aria-label="기록 삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* v1.3.2 1분 무료 Google Forms 베타 피드백 1버튼 카드 (확정안 4-A · PII 미전송) */}
      <div className="pt-1">
        {feedbackFormUrl ? (
          <a
            href={feedbackFormUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/50 px-4 py-3 flex items-center justify-between gap-3 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <MessageSquarePlus className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-black text-slate-100 truncate">
                  1분 베타 피드백 남기기 · 버그/아이디어 제보
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  개인정보·위치정보 전송 없음 · 새 창에서 Google Forms 열기
                </div>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
          </a>
        ) : (
          <button
            type="button"
            onClick={() => {
              setFeedbackNotice('1분 베타 피드백 설문 링크를 준비 중이에요! 연결 즉시 바로 참여할 수 있어요 🐾');
              window.setTimeout(() => setFeedbackNotice(null), 2600);
            }}
            className="w-full rounded-2xl bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 px-4 py-3 flex items-center justify-between gap-3 text-left transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <MessageSquarePlus className="w-4 h-4 text-amber-400/80 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-200 truncate">
                  1분 베타 피드백 남기기 · 버그/아이디어 제보
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                  {feedbackNotice ?? '설문 링크 연결 준비 중 (Vercel 환경변수 연동 시 즉시 활성화)'}
                </div>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-slate-600 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
};
