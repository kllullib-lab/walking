import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Download, Share2, CheckCircle2, Trash2, Sparkles } from 'lucide-react';
import { formatDistanceKm, formatDuration, withWaGwa } from '../utils/koreanParticle';
import { formatStampDateBadge } from '../utils/stampSystem';
import { getCurrentMonthlyTheme } from '../utils/monthlyTheme';
import {
  NEWYEAR_2027_EVENT_CODE,
  NEWYEAR_2027_TITLE,
  isNewYearChallengeActive,
} from '../utils/newYearChallenge';
import {
  NEW_YEAR_RESOLUTIONS,
  formatResolutionBadge,
  loadSavedResolutionId,
  saveResolutionId,
  type NewYearResolutionId,
} from '../utils/newYearResolution';
import type { PendingWalkDraft, Profile } from '../types/database';

type CardSkin = 'dark' | 'gold' | 'hologram';

interface ResultPageProps {
  draft: PendingWalkDraft | null;
  profile: Profile;
  myRank?: number;
  onSaveWalk: (draft: PendingWalkDraft) => Promise<void>;
  onDiscardWalk: () => void;
}

const DRAFT_RECOVERY_KEY = 'walkking_pending_result_v112';

export const ResultPage: React.FC<ResultPageProps> = ({
  draft,
  profile,
  myRank,
  onSaveWalk,
  onDiscardWalk,
}) => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [skin, setSkin] = useState<CardSkin>('dark');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [resolutionId, setResolutionId] = useState<NewYearResolutionId | null>(() => loadSavedResolutionId());

  // 카메라 촬영 후 모바일 브라우저 리로드 복구 (v1.1.1)
  const activeDraft: PendingWalkDraft | null = React.useMemo(() => {
    if (draft) {
      try {
        sessionStorage.setItem(DRAFT_RECOVERY_KEY, JSON.stringify(draft));
      } catch {
        // ignore
      }
      return draft;
    }
    try {
      const cached = sessionStorage.getItem(DRAFT_RECOVERY_KEY);
      if (cached) return JSON.parse(cached) as PendingWalkDraft;
    } catch {
      // ignore
    }
    return null;
  }, [draft]);

  // 0 Bytes 클라이언트 HTML5 Canvas 포토카드 렌더링
  useEffect(() => {
    if (!activeDraft || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;

    const drawCard = (img?: HTMLImageElement) => {
      // 1. 배경 스킨
      if (skin === 'gold') {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#1c1917');
        grad.addColorStop(0.5, '#78350f');
        grad.addColorStop(1, '#f59e0b');
        ctx.fillStyle = grad;
      } else if (skin === 'hologram') {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.5, '#4c1d95');
        grad.addColorStop(1, '#06b6d4');
        ctx.fillStyle = grad;
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#020617');
        ctx.fillStyle = grad;
      }
      ctx.fillRect(0, 0, W, H);

      // 2. 사용자 사진 (있을 경우 중앙 커버)
      if (img) {
        const scale = Math.max(W / img.width, H / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
        const overlay = ctx.createLinearGradient(0, 0, 0, H);
        overlay.addColorStop(0, 'rgba(0,0,0,0.45)');
        overlay.addColorStop(0.5, 'rgba(0,0,0,0.15)');
        overlay.addColorStop(1, 'rgba(0,0,0,0.82)');
        ctx.fillStyle = overlay;
        ctx.fillRect(0, 0, W, H);
      }

      // 3. 상단 월간 랜드마크 테마 배지 (동네 미노출) + 신년 첫 주 한정 황금 배지
      const walkEndDate = new Date(activeDraft.endedAt);
      const effectiveDate = Number.isNaN(walkEndDate.getTime()) ? new Date() : walkEndDate;
      const currentTheme = getCurrentMonthlyTheme(effectiveDate);
      const isNewYearWalk = isNewYearChallengeActive(effectiveDate);

      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(64, 64, 520, 68);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(`${currentTheme.emoji} ${currentTheme.month}월 테마 · ${currentTheme.shortTitle}`, 88, 110, 472);

      if (isNewYearWalk) {
        ctx.save();
        const nyGrad = ctx.createLinearGradient(608, 64, 1016, 132);
        nyGrad.addColorStop(0, 'rgba(245, 158, 11, 0.34)');
        nyGrad.addColorStop(1, 'rgba(234, 179, 8, 0.22)');
        ctx.fillStyle = nyGrad;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(608, 64, 408, 68, 18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.font = '900 28px sans-serif';
        ctx.fillText(`🌅 ${NEWYEAR_2027_TITLE}`, 812, 108, 368);
        ctx.restore();
        ctx.textAlign = 'left';
      }

      // 4. 중앙 초대형 거리 텍스트
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 180px sans-serif';
      ctx.fillText(`${formatDistanceKm(activeDraft.distanceM)}`, 64, 930);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText('km 산책 완료!', 64, 1005);

      // 5. 파트너 이름(다견 합산 + 와/과 한국어 조사 자동 처리) + 시간
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 40px sans-serif';
      const displayPartnerName =
        activeDraft.coPartnerNames && activeDraft.coPartnerNames.length > 0
          ? activeDraft.coPartnerNames.join(' & ')
          : activeDraft.partnerName;
      const titleLine = `${activeDraft.partnerEmoji} ${withWaGwa(displayPartnerName)} 함께한 산책`;
      let titleFontSize = 42;
      ctx.font = `bold ${titleFontSize}px sans-serif`;
      while (ctx.measureText(titleLine).width > 680 && titleFontSize > 24) {
        titleFontSize -= 2;
        ctx.font = `bold ${titleFontSize}px sans-serif`;
      }
      ctx.fillText(titleLine, 64, 1100, 680);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '32px sans-serif';
      const coTag =
        activeDraft.coPartnerIds && activeDraft.coPartnerIds.length > 0
          ? ` · ${activeDraft.coPartnerIds.length + 1}마리 동시 적립`
          : '';
      ctx.fillText(
        `시간 ${formatDuration(activeDraft.durationSec)} · 닉네임 ${profile.nickname}${coTag}`,
        64,
        1165,
        650
      );

      // 6. v1.3 하단 전국 도전장 초대 배지 + 워터마크 (우측 도장과 비중첩)
      const resolutionText = formatResolutionBadge(resolutionId);
      const rankBadgeLabel = resolutionText
        ? resolutionText
        : myRank && myRank > 0 && myRank <= 50
        ? `🏆 전국 ${myRank}위 · ${currentTheme.month}월 산책 챌린지 도전하기 🐾`
        : `🏆 ${currentTheme.month}월 ${currentTheme.shortTitle} 챌린지 도전하기 🐾`;
      ctx.save();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(64, 1205, 650, 62, 31);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(rankBadgeLabel, 92, 1246, 594);
      ctx.restore();

      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('나는야 산책왕이될꺼야 · 집 주소·경로 비저장 안심 랭킹', 64, 1312);

      // 7. v1.3.2 우측 하단 인장 도장 (평시 '🐾 산책 완료!' / 신년 첫 주 '🌅 2027 새해 완주' 황금 스탬프, 0 Bytes)
      const stampText = formatStampDateBadge(activeDraft.endedAt);
      const stampParts = stampText.split(' ');
      const datePart = stampParts[stampParts.length - 1] || '';
      ctx.save();
      ctx.translate(875, 1135);
      ctx.rotate(-0.18);
      const stampColor = isNewYearWalk ? '#fde047' : skin === 'gold' ? '#fef08a' : '#fb7185';
      ctx.strokeStyle = stampColor;
      ctx.fillStyle = isNewYearWalk
        ? 'rgba(69,26,3,0.78)'
        : skin === 'gold'
        ? 'rgba(28,25,23,0.55)'
        : 'rgba(15,23,42,0.72)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, 128, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.lineWidth = 2.5;
      if (isNewYearWalk) ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 112, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = stampColor;
      ctx.textAlign = 'center';
      ctx.font = isNewYearWalk ? '900 28px sans-serif' : 'bold 34px sans-serif';
      ctx.fillText(isNewYearWalk ? '🌅 2027 새해 완주' : '🐾 산책 완료!', 0, -14);
      ctx.font = '900 44px sans-serif';
      ctx.fillText(datePart, 0, 42);
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(isNewYearWalk ? 'NEW YEAR 2027' : 'WALKKING STAMP', 0, 78);
      ctx.restore();
      ctx.textAlign = 'left';
    };

    if (photoUrl) {
      const img = new Image();
      img.onload = () => drawCard(img);
      img.src = photoUrl;
    } else {
      drawCard();
    }
  }, [activeDraft, skin, photoUrl, profile, myRank, resolutionId]);

  if (!activeDraft) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <p className="text-slate-400 mb-4">저장할 산책 기록이 없어요.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-5 py-3 rounded-xl bg-amber-400 text-slate-950 font-bold"
        >
          산책 화면으로 돌아가기
        </button>
      </div>
    );
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
  };

  const handleDownloadCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `walkking-${activeDraft.partnerName}-${formatDistanceKm(activeDraft.distanceM)}km.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const showShareNotice = (msg: string) => {
    setShareFeedback(msg);
    window.setTimeout(() => setShareFeedback(null), 3200);
  };

  const isNewYearWalkUi = isNewYearChallengeActive(new Date(activeDraft.endedAt));

  const handleShareCard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const shareUrl = isNewYearWalkUi
      ? `${window.location.origin}/leaderboard?event=${NEWYEAR_2027_EVENT_CODE}&ref=ny2027_card`
      : `${window.location.origin}/leaderboard`;
    const theme = getCurrentMonthlyTheme(new Date(activeDraft.endedAt));
    const rankPhrase = myRank && myRank <= 50 ? ` (전국 ${myRank}위 도전 중!)` : '';
    const shareText = isNewYearWalkUi
      ? `🌅 2027 새해 첫 산책 완주! ${withWaGwa(activeDraft.partnerName)} ${formatDistanceKm(activeDraft.distanceM)}km 걸었어요${rankPhrase} 1월 첫 주 한정 0원 황금 프레임 받으러 가요 🐾`
      : `${withWaGwa(activeDraft.partnerName)} ${formatDistanceKm(activeDraft.distanceM)}km 산책 완료!${rankPhrase} 동네·주소 안 남는 전국 산책왕 ${theme.month}월 ${theme.shortTitle} 챌린지 같이 해요 🐾`;

    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob && typeof navigator.share === 'function') {
        const file = new File([blob], 'walkking-card.png', { type: 'image/png' });
        const canShareFiles =
          typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

        if (canShareFiles) {
          await navigator.share({
            title: '나는야 산책왕이될꺼야 🐾',
            text: shareText,
            url: shareUrl,
            files: [file],
          });
          showShareNotice('카톡·인스타 공유가 완료되었어요! 🐾');
          return;
        }
      }
    } catch (err) {
      // 사용자가 네이티브 공유 시트를 취소한 경우 불필요한 다운로드 방지
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
    }

    // 미지원 브라우저 폴백: PNG 즉시 저장 + 도전장 초대 링크 클립보드 복사
    handleDownloadCard();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        showShareNotice('포토카드 저장 + 동네 도전장 링크가 복사되었어요! 🐾');
        return;
      }
    } catch {
      // 클립보드 권한 거부 시 무시
    }
    showShareNotice('포토카드가 기기에 저장되었어요! 앨범에서 바로 공유해 보세요 📸');
  };

  const handleSave = async () => {
    if (saving || saved) return;
    setSaving(true);
    try {
      await onSaveWalk(activeDraft);
      sessionStorage.removeItem(DRAFT_RECOVERY_KEY);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    if (!window.confirm('이번 산책 기록을 저장하지 않고 버릴까요?')) return;
    sessionStorage.removeItem(DRAFT_RECOVERY_KEY);
    onDiscardWalk();
    navigate('/');
  };

  return (
    <div className="px-4 pt-4 pb-28 max-w-md mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">산책 완료! 1초 인증카드</h1>
        <span className="text-xs text-slate-400">서버 이미지 저장 0 Bytes</span>
      </div>

      {isNewYearWalkUi && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-orange-500/20 border border-yellow-300/50 px-3.5 py-2.5 text-xs font-bold text-amber-100 flex items-center gap-2">
          <span className="text-base shrink-0">🌅</span>
          <span>2027 신년 첫 주 완주! 황금 스탬프 &amp; &apos;{NEWYEAR_2027_TITLE}&apos; 칭호가 자동 적용되었어요.</span>
        </div>
      )}

      {/* 포토카드 미리보기 */}
      <div className="rounded-3xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl">
        <canvas ref={canvasRef} className="w-full h-auto block" />
      </div>

      {/* 스킨 선택 + 사진 추가 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(['dark', 'gold', 'hologram'] as CardSkin[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSkin(s)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                skin === s
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-900 text-slate-300 border-slate-800'
              }`}
            >
              {s === 'dark' ? '기본 다크' : s === 'gold' ? '👑 골드' : '✨ 홀로그램'}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 text-slate-100 text-xs font-bold cursor-pointer">
          <Camera className="w-4 h-4 text-amber-400" />
          사진 넣기
          <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
        </label>
      </div>

      {/* v1.3.5 2027 새해 산책 다짐 4종 프리셋 (1탭 포토카드 반영 · DB 0 Bytes) */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            2027 새해 산책 다짐 (포토카드 문구)
          </span>
          {resolutionId && (
            <button
              type="button"
              onClick={() => {
                setResolutionId(null);
                saveResolutionId(null);
              }}
              className="text-[11px] text-slate-400 hover:text-slate-200 underline"
            >
              기본 문구로
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {NEW_YEAR_RESOLUTIONS.map((preset) => {
            const active = resolutionId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const next = active ? null : preset.id;
                  setResolutionId(next);
                  saveResolutionId(next);
                }}
                className={`px-2.5 py-2 rounded-xl text-xs font-bold border text-left transition-colors ${
                  active
                    ? 'bg-amber-400/20 text-amber-200 border-amber-400'
                    : 'bg-slate-950/70 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {preset.emoji} {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 공유 / 다운로드 */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownloadCard}
          className="py-3.5 rounded-2xl bg-slate-900 border border-slate-700 text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4" />
          이미지 저장
        </button>
        <button
          type="button"
          onClick={handleShareCard}
          className="py-3.5 rounded-2xl bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <Share2 className="w-4 h-4" />
          카톡·인스타 공유
        </button>
      </div>

      {shareFeedback && (
        <div
          role="status"
          className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-2.5 text-xs font-bold text-emerald-300 text-center"
        >
          {shareFeedback}
        </div>
      )}

      {/* 랭킹 반영 저장 버튼 */}
      {!saved ? (
        <div className="space-y-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full py-4 rounded-2xl bg-amber-400 text-slate-950 font-black text-base flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            {saving ? '랭킹에 반영 중...' : '전국 랭킹 & 월간 챌린지에 등록하기'}
          </button>
          <button
            type="button"
            onClick={handleDiscard}
            className="w-full py-2 text-xs text-slate-500 inline-flex items-center justify-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            이번 기록 저장하지 않고 버리기
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => navigate('/leaderboard')}
          className="w-full py-4 rounded-2xl bg-emerald-400 text-slate-950 font-black text-base flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5" />
          등록 완료! 내 순위 확인하러 가기
        </button>
      )}
    </div>
  );
};
