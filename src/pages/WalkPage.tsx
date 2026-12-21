import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  Moon,
  Volume2,
  VolumeX,
  AlertTriangle,
  ShieldCheck,
  Footprints,
  X,
} from 'lucide-react';
import { useWalkTracker } from '../hooks/useWalkTracker';
import { LiveRankOvertakeCard } from '../components/LiveRankOvertakeCard';
import { formatDistanceKm, formatDuration } from '../utils/koreanParticle';
import { isDemoMode } from '../lib/supabase';
import type { LeaderboardEntry, Partner, PendingWalkDraft } from '../types/database';

interface WalkPageProps {
  partners: Partner[];
  selectedPartner: Partner;
  onSelectPartner: (partner: Partner) => void;
  leaderboard: LeaderboardEntry[];
  myUserId: string;
  myWeeklyDistanceM: number;
  onCompleteWalk: (draft: PendingWalkDraft) => void;
}

export const WalkPage: React.FC<WalkPageProps> = ({
  partners,
  selectedPartner,
  onSelectPartner,
  leaderboard,
  myUserId,
  myWeeklyDistanceM,
  onCompleteWalk,
}) => {
  const navigate = useNavigate();
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [pocketMode, setPocketMode] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([selectedPartner.id]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  };

  useEffect(() => {
    setSelectedIds((prev) => {
      const valid = prev.filter((id) => partners.some((p) => p.id === id));
      return valid.length > 0 ? valid : [selectedPartner.id];
    });
  }, [partners, selectedPartner.id]);

  const activePartners = partners.filter((p) => selectedIds.includes(p.id));
  const resolvedPartners = activePartners.length > 0 ? activePartners : [selectedPartner];
  const primaryPartner = resolvedPartners[0];
  const combinedPartnerLabel = resolvedPartners.map((p) => p.name).join(' & ');

  const togglePartner = (partner: Partner) => {
    const exists = selectedIds.includes(partner.id);
    if (exists) {
      if (selectedIds.length <= 1) {
        showToast('최소 1마리 이상의 파트너를 선택해 주세요.');
        return;
      }
      const next = selectedIds.filter((id) => id !== partner.id);
      setSelectedIds(next);
      const nextPrimary = partners.find((p) => p.id === next[0]);
      if (nextPrimary) onSelectPartner(nextPrimary);
      return;
    }
    if (selectedIds.length >= 3) {
      showToast('다견·다인형 동시 산책은 최대 3마리까지 선택할 수 있어요!');
      return;
    }
    const next = [...selectedIds, partner.id];
    setSelectedIds(next);
    onSelectPartner(partner);
  };

  const {
    state,
    startCountdown,
    pause,
    resume,
    cancelAndReset,
    dismissBackgroundWarning,
    simulateStep,
    clearSavedBackup,
  } = useWalkTracker(voiceEnabled);

  const finishWalk = () => {
    if (state.distanceM < 50) {
      showToast('최소 50m 이상 걸어야 랭킹에 기록할 수 있어요!');
      return;
    }
    const coPartnerIds = resolvedPartners.slice(1).map((p) => p.id);
    const draft: PendingWalkDraft = {
      partnerId: primaryPartner.id,
      coPartnerIds,
      partnerName: combinedPartnerLabel,
      coPartnerNames: resolvedPartners.map((p) => p.name),
      partnerEmoji: primaryPartner.emoji,
      league: primaryPartner.league,
      distanceM: state.distanceM,
      durationSec: Math.max(30, state.durationSec),
      startedAt: state.startedAt || new Date().toISOString(),
      endedAt: new Date().toISOString(),
    };
    setPocketMode(false);
    clearSavedBackup();
    onCompleteWalk(draft);
    navigate('/result');
  };

  // 2단계 꾹 눌러 종료 (1.2초 홀드)
  const startHoldFinish = () => {
    const start = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - start) / 1200) * 100));
      setHoldProgress(pct);
      if (pct >= 100) {
        if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        setHoldProgress(0);
        finishWalk();
      }
    }, 40);
  };

  const stopHoldFinish = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  // v1.2.4 AMOLED #000000 절전 다크 모드 오버레이 (화면 유지 · GPS 끊김 방지)
  if (pocketMode) {
    return (
      <div
        onDoubleClick={() => setPocketMode(false)}
        role="region"
        aria-label="AMOLED 절전 산책 모드"
        className="fixed inset-0 z-50 bg-[#000000] text-slate-300 flex flex-col items-center justify-between py-12 px-8 select-none"
      >
        <div className="text-center space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold text-emerald-400/90">
            🔋 AMOLED 절전 중 · 화면 유지로 GPS 끊김 방지
          </span>
          <p className="text-xs text-slate-500">
            {resolvedPartners.map((p) => p.emoji).join('')} {combinedPartnerLabel} ·{' '}
            {state.status === 'paused' || state.status === 'auto_paused' ? '일시정지' : '실시간 기록 중'}
          </p>
        </div>

        <div className="text-center">
          <div className="text-7xl font-black text-amber-400/90 tabular-nums tracking-tight">
            {formatDistanceKm(state.distanceM)}
            <span className="text-xl ml-1.5 text-slate-500">km</span>
          </div>
          <div className="text-xl text-slate-400 mt-2 tabular-nums font-bold">
            {formatDuration(state.durationSec)}
          </div>
          <p className="text-[11px] text-slate-600 mt-4">
            화면을 두 번 탭하거나 아래 버튼으로 밝힐 수 있어요
          </p>
        </div>

        <div className="w-full max-w-xs space-y-3">
          <button
            type="button"
            onClick={() => setPocketMode(false)}
            className="w-full py-3.5 rounded-2xl border border-slate-800 bg-slate-950 text-slate-200 text-sm font-bold"
          >
            ☀️ 화면 밝히기 (절전 해제)
          </button>
          <button
            type="button"
            onMouseDown={startHoldFinish}
            onMouseUp={stopHoldFinish}
            onMouseLeave={stopHoldFinish}
            onTouchStart={startHoldFinish}
            onTouchEnd={stopHoldFinish}
            className="relative w-full py-3.5 rounded-2xl border border-rose-900/70 bg-rose-950/50 text-rose-300 text-xs font-black overflow-hidden"
          >
            <div
              className="absolute inset-y-0 left-0 bg-rose-500/40 transition-all duration-75"
              style={{ width: `${holdProgress}%` }}
            />
            <span className="relative z-10">
              {holdProgress > 0 ? `종료 중... ${holdProgress}%` : '꾹 눌러 바로 산책 종료 (1.2초)'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  // 3·2·1 카운트다운 풀스크린
  if (state.status === 'countdown') {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center text-center px-6">
        <div className="text-8xl font-black text-amber-400 animate-pulse">{state.countdown}</div>
        <p className="mt-4 text-slate-300 font-semibold">
          {resolvedPartners.map((p) => p.emoji).join('')} {combinedPartnerLabel}와 산책을 시작합니다!
        </p>
      </div>
    );
  }

  const isActive = state.status !== 'idle';

  return (
    <div className="px-4 pt-4 pb-28 max-w-md mx-auto space-y-4">
      {/* 상단 안심 배지 + 음성 토글 */}
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" />
          경로·집 주소 비저장 안심 측정
        </span>
        <div className="flex items-center gap-1.5">
          {isActive && (
            <button
              type="button"
              onClick={() => setPocketMode(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-amber-400/40 text-amber-300 text-xs font-bold"
              aria-label="AMOLED 절전 모드 켜기"
            >
              <Moon className="w-3.5 h-3.5" />
              절전 모드
            </button>
          )}
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
            aria-label="음성 안내 토글"
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* iOS Safari 백그라운드 전환 경고 배너 */}
      {state.backgroundWarningSec !== null && (
        <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-3.5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-100 flex-1 leading-relaxed">
            화면을 끄거나 다른 앱을 본 <strong>{state.backgroundWarningSec}초</strong> 동안은 iOS 정책상 GPS가 멈출 수 있어요.
            산책 중에는 아래 <strong>포켓모드</strong>를 켜두면 배터리를 아끼면서 끊김 없이 측정됩니다.
          </div>
          <button
            type="button"
            onClick={dismissBackgroundWarning}
            className="text-amber-300 p-1"
            aria-label="경고 닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 인앱 비차단 토스트 (50m 미만 종료·최대 3마리 초과 안내) */}
      {toastMsg && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm rounded-2xl bg-slate-900/95 border border-amber-400/60 px-4 py-3 text-xs font-bold text-amber-200 shadow-xl text-center"
        >
          🐾 {toastMsg}
        </div>
      )}

      {/* 다견·다인형 복수 체크 파트너 선택 (최대 3마리 · v1.2) */}
      {!isActive && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-xs text-slate-300 font-semibold">오늘 함께 걸을 파트너 (최대 3마리 복수 선택)</p>
            <span className="text-[11px] font-bold text-amber-300">{resolvedPartners.length}/3 선택</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {partners.map((p) => {
              const selected = selectedIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePartner(p)}
                  className={`shrink-0 px-3.5 py-2 rounded-xl border text-sm font-semibold transition flex items-center gap-1.5 ${
                    selected
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  <span className="text-xs">{selected ? '☑' : '☐'}</span>
                  <span>{p.emoji} {p.name}</span>
                  <span className="text-[11px] opacity-75">
                    {p.league === 'doll' ? '솜뭉치' : '강아지'}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            동네 랭킹은 보호자 계정 1표로 공정 집계되고, 개별 누적 거리·계급·도장은 선택한 전원에게 적립됩니다.
          </p>
        </div>
      )}

      {/* 실시간 순위 추월 게이지 (v1.1.2) */}
      <LiveRankOvertakeCard
        currentWalkDistanceM={state.distanceM}
        myBaseWeeklyDistanceM={myWeeklyDistanceM}
        leaderboard={leaderboard}
        myUserId={myUserId}
      />

      {/* 산책왕 초대형 계기판 */}
      <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 text-center">
        <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">
          {state.status === 'auto_paused'
            ? '⏸️ 잠시 멈춤 감지 (Auto-Pause)'
            : state.status === 'paused'
            ? '⏸️ 일시정지 중'
            : isActive
            ? '🟢 실시간 산책 기록 중'
            : '산책 준비 완료'}
        </div>
        <div className="text-7xl font-black tracking-tight tabular-nums text-white my-2">
          {formatDistanceKm(state.distanceM)}
        </div>
        <div className="text-sm font-semibold text-amber-400">킬로미터 (km)</div>

        <div className="grid grid-cols-2 gap-3 mt-6 pt-5 border-t border-slate-800">
          <div>
            <div className="text-xs text-slate-400">산책 시간</div>
            <div className="text-2xl font-bold tabular-nums mt-0.5">
              {formatDuration(state.durationSec)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">현재 속도</div>
            <div className="text-2xl font-bold tabular-nums mt-0.5">
              {state.currentSpeedKmh.toFixed(1)} <span className="text-xs text-slate-400">km/h</span>
            </div>
          </div>
        </div>

        {state.gpsError && (
          <p className="mt-4 text-xs text-rose-400 bg-rose-500/10 rounded-xl p-2.5">{state.gpsError}</p>
        )}
      </div>

      {/* 체험 모드 시뮬레이션 컨트롤 */}
      {isDemoMode && isActive && (
        <button
          type="button"
          onClick={() => simulateStep(120)}
          className="w-full py-3 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-sm font-bold flex items-center justify-center gap-2"
        >
          <Footprints className="w-4 h-4" />
          [체험 모드] +120m 산책 시뮬레이션 (추월 게이지 테스트)
        </button>
      )}

      {/* 액션 버튼 영역 */}
      {!isActive ? (
        <button
          type="button"
          onClick={startCountdown}
          className="w-full py-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-slate-950 font-black text-lg flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
        >
          <Play className="w-5 h-5 fill-current" />
          산책 시작하기
        </button>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {state.status === 'walking' ? (
              <button
                type="button"
                onClick={pause}
                className="py-4 rounded-2xl bg-slate-800 text-white font-bold flex items-center justify-center gap-2"
              >
                <Pause className="w-5 h-5" />
                일시정지
              </button>
            ) : (
              <button
                type="button"
                onClick={resume}
                className="py-4 rounded-2xl bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5 fill-current" />
                계속 걷기
              </button>
            )}

            <button
              type="button"
              onClick={() => setPocketMode(true)}
              className="py-4 rounded-2xl bg-slate-900 border border-slate-700 text-amber-300 font-bold flex items-center justify-center gap-2"
            >
              <Moon className="w-5 h-5" />
              포켓모드
            </button>
          </div>

          {/* 2단계 꾹 눌러 종료 버튼 */}
          <button
            type="button"
            onMouseDown={startHoldFinish}
            onMouseUp={stopHoldFinish}
            onMouseLeave={stopHoldFinish}
            onTouchStart={startHoldFinish}
            onTouchEnd={stopHoldFinish}
            className="relative w-full py-4 rounded-2xl bg-rose-600/90 text-white font-black overflow-hidden select-none"
          >
            <div
              className="absolute inset-y-0 left-0 bg-rose-400/50 transition-all duration-75"
              style={{ width: `${holdProgress}%` }}
            />
            <span className="relative z-10">
              {holdProgress > 0 ? `종료 중... ${holdProgress}%` : '꾹 눌러 산책 종료 (1.2초)'}
            </span>
          </button>

          {/* v1.1.1 산책 취소(버리기) */}
          {!showCancelConfirm ? (
            <button
              type="button"
              onClick={() => setShowCancelConfirm(true)}
              className="w-full py-2 text-xs text-slate-500 underline"
            >
              이번 산책 기록 취소하기
            </button>
          ) : (
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center justify-between text-xs">
              <span className="text-slate-300">기록을 저장하지 않고 취소할까요?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300"
                >
                  아니오
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCancelConfirm(false);
                    cancelAndReset();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-bold"
                >
                  취소 확정
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
