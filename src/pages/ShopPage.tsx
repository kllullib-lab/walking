import React, { useState } from 'react';
import { Sparkles, Check, Info } from 'lucide-react';
import type { EquippedCosmetics, Partner, WalkRecord } from '../types/database';
import {
  FRAME_ITEMS,
  HAT_ITEMS,
  TRAIL_ITEMS,
  getEffectiveFrameClass,
  getEffectiveTrailFx,
  getHatBadge,
} from '../utils/cosmetics';
import { WALKKING_LEVELS } from '../utils/levelSystem';
import { buildWeeklyStampBoard } from '../utils/stampSystem';
import { getNewYearChallengeState } from '../utils/newYearChallenge';

interface ShopPageProps {
  primaryPartner: Partner;
  walks: WalkRecord[];
  myRank: number;
  cosmetics: EquippedCosmetics;
  onUpdateCosmetics: (next: EquippedCosmetics) => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  primaryPartner,
  walks,
  myRank,
  cosmetics,
  onUpdateCosmetics,
}) => {
  const [toast, setToast] = useState<string | null>(null);
  const stampBoard = buildWeeklyStampBoard(walks);
  const nyState = getNewYearChallengeState(walks);
  const totalDistanceM = walks.reduce((sum, w) => sum + w.distance_m, 0);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  };

  const equipFrame = (frameId: string, label: string, isPaidPreview: boolean) => {
    onUpdateCosmetics({ ...cosmetics, frame: frameId });
    notify(
      isPaidPreview
        ? `✨ '${label}' 얼리어답터 베타 무료 체험 장착 완료!`
        : `✅ '${label}' 장착 완료! 트랙 맵에 즉시 반영되었어요.`
    );
  };

  const equipTrail = (trailId: string, label: string, isPaidPreview: boolean) => {
    onUpdateCosmetics({ ...cosmetics, trail: trailId });
    notify(
      isPaidPreview
        ? `✨ '${label}' 얼리어답터 베타 무료 체험 장착 완료!`
        : `✅ '${label}' 발자국 이펙트가 적용되었어요.`
    );
  };

  const equipHat = (hatId: string, label: string, isPaidPreview: boolean) => {
    onUpdateCosmetics({ ...cosmetics, hat: hatId });
    notify(
      isPaidPreview
        ? `✨ '${label}' 얼리어답터 베타 무료 체험 장착 완료!`
        : `✅ '${label}' 액세서리가 적용되었어요.`
    );
  };

  const previewRing = getEffectiveFrameClass(myRank, cosmetics.frame);
  const previewTrail = getEffectiveTrailFx(cosmetics.trail, totalDistanceM);
  const previewHat = getHatBadge(cosmetics.hat);

  return (
    <div className="px-4 pt-4 pb-28 max-w-md mx-auto space-y-5">
      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm rounded-2xl bg-slate-900/95 border border-amber-400/60 px-4 py-3 text-xs font-bold text-amber-200 shadow-xl text-center"
        >
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-xl font-black flex items-center gap-1.5">
          <Sparkles className="w-5 h-5 text-amber-400" />
          아바타 꾸미기 상점
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          트랙 맵 위 우리 아이를 꾸며보세요 · 얼리어답터 베타 전 아이템 무료 해금
        </p>
      </div>

      {/* 실시간 트랙 아바타 미리보기 */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/60 border border-slate-800 p-5 flex items-center gap-4">
        <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
          {previewTrail.fx && (
            <span className={`absolute -left-2 bottom-1 text-base animate-pulse ${previewTrail.glowClass}`}>
              {previewTrail.fx}
            </span>
          )}
          {previewHat && (
            <span className="absolute -top-2.5 right-0 text-lg z-10">{previewHat}</span>
          )}
          <div
            className={`w-14 h-14 rounded-full bg-slate-950 flex items-center justify-center text-3xl animate-walkking-bob ${previewRing}`}
          >
            {primaryPartner.emoji}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-black text-white">{primaryPartner.name} 미리보기</div>
          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
            현재 <strong className="text-emerald-300">{previewTrail.label}</strong> 적용 중 · 랭킹 트랙 맵에 즉시 반영됩니다.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              🍀 이번 주 완주 도장 {stampBoard.completedDays}/5일{' '}
              {stampBoard.cloverRewardUnlocked ? '(클로버 프레임 해금!)' : ''}
            </div>
            {(nyState.isTeaser || nyState.isActive || nyState.rewardUnlocked) && (
              <div className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/40">
                🌅 {nyState.rewardUnlocked ? `'${nyState.title}' 칭호 해금!` : '2027 신년 첫 산책 보상 대기중'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 무료 베타 정책 안내 */}
      <div className="rounded-2xl bg-indigo-500/10 border border-indigo-400/30 px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] text-indigo-200 leading-relaxed">
        <Info className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" />
        <span>
          핵심 산책·랭킹·주간 도장판과 <strong>Lv.1~Lv.6 자동 발자국 진화</strong>는 평생 100% 무료입니다. 시즌 꾸미기 아이템도 <strong>얼리어답터 베타 베타 기간</strong>에는 누구나 무료로 자유롭게 장착해 볼 수 있어요!
        </span>
      </div>

      {/* 1. 프로필 프레임 */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-black text-slate-200">1. 프로필 프레임</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {FRAME_ITEMS.map((item) => {
            const active = cosmetics.frame === item.id;
            const isPaidPreview = item.unlockType === 'shop_v13' || item.unlockType === 'rank_or_shop';
            const isNewYearEvent = item.unlockType === 'event_newyear_2027';
            const nyLocked = isNewYearEvent && !nyState.rewardUnlocked;
            const subLabel =
              item.unlockType === 'free'
                ? '평생 무료'
                : isNewYearEvent
                ? nyState.rewardUnlocked
                  ? '🌅 2027 신년 보상 해금 완료!'
                  : '🔒 1/1~1/7 산책 1회 시 0원 해금'
                : item.unlockType === 'stamp_5'
                ? '🍀 주 5회 완주 도장 무료 보상'
                : '🎁 얼리어답터 무료 체험';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (nyLocked) {
                    notify('🌅 2027년 1월 1~7일 1회 이상 산책을 완료하면 무료로 자동 해금돼요!');
                    return;
                  }
                  equipFrame(item.id, item.name, isPaidPreview);
                }}
                className={`rounded-2xl p-3.5 border text-left transition flex flex-col justify-between gap-2 ${
                  active
                    ? 'bg-amber-400/15 border-amber-400 text-white'
                    : nyLocked
                    ? 'bg-slate-900/60 border-amber-500/30 text-slate-400 hover:border-amber-400/50'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl">{item.icon}</span>
                  {active ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                      <Check className="w-3 h-3" /> 장착중
                    </span>
                  ) : isNewYearEvent ? (
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-yellow-400/15 text-yellow-300 border border-yellow-400/30">
                      0원 한정
                    </span>
                  ) : null}
                </div>
                <div>
                  <div className="text-xs font-bold">{item.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{subLabel}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. 트랙 발자국 이펙트 (레벨 연동 자동 업그레이드 포함) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-200">2. 트랙 발자국 이펙트</h2>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            현재 Lv.{previewTrail.level.lv} {previewTrail.level.trailIcon}
          </span>
        </div>

        {/* 6단계 레벨 발자국 자동 진화 미리보기 바 */}
        <div className="grid grid-cols-6 gap-1 rounded-2xl bg-slate-900/90 border border-slate-800 p-2">
          {WALKKING_LEVELS.map((lvl) => {
            const unlocked = previewTrail.level.lv >= lvl.lv;
            const isCurrent = previewTrail.level.lv === lvl.lv;
            return (
              <div
                key={lvl.id}
                className={`rounded-xl py-1.5 px-1 text-center border transition ${
                  isCurrent
                    ? 'bg-emerald-500/20 border-emerald-400 text-white'
                    : unlocked
                    ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                    : 'bg-slate-950/70 border-slate-800/70 text-slate-500 opacity-60'
                }`}
              >
                <div className={`text-sm ${unlocked ? lvl.trailGlowClass : ''}`}>{lvl.trailIcon}</div>
                <div className="text-[9px] font-black mt-0.5">Lv.{lvl.lv}</div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {TRAIL_ITEMS.map((item) => {
            const active = cosmetics.trail === item.id;
            const icon = item.id === 'none' ? previewTrail.level.trailIcon : item.fx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => equipTrail(item.id, item.name, item.unlockType === 'shop_v13')}
                className={`rounded-2xl p-3.5 border text-left transition flex flex-col justify-between gap-2 ${
                  active
                    ? 'bg-amber-400/15 border-amber-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xl ${item.id === 'none' ? previewTrail.level.trailGlowClass : ''}`}>
                    {icon}
                  </span>
                  {active && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                      <Check className="w-3 h-3" /> 장착중
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold">{item.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {item.id === 'none'
                      ? `현재 적용: Lv.${previewTrail.level.lv} ${previewTrail.level.trailName}`
                      : '🎁 얼리어답터 무료 체험'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. 아바타 액세서리 */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-black text-slate-200">3. 아바타 액세서리</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {HAT_ITEMS.map((item) => {
            const active = cosmetics.hat === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => equipHat(item.id, item.name, item.unlockType === 'shop_v13')}
                className={`rounded-2xl p-3.5 border text-left transition flex flex-col justify-between gap-2 ${
                  active
                    ? 'bg-amber-400/15 border-amber-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl">{item.badge || '🚫'}</span>
                  {active && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                      <Check className="w-3 h-3" /> 장착중
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold">{item.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{item.unlockType === 'free' ? '평생 무료' : '🎁 얼리어답터 무료 체험'}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
