import { formatDistanceKm } from './koreanParticle';
import type { HallOfFameWinner } from '../types/database';

/**
 * 주간 1위 '명예의 전당' 4:5(1080x1350) 황금 트로피 공유 포토카드 생성기 (v1.3.4)
 * - 100% 로컬 브라우저 Canvas 2D 처리 (서버 전송 0 Bytes · 외부 라이브러리 0건)
 * - 위치/주소 정보 미포함 (주차 라벨, 반려견/솜뭉치 이름, 닉네임, 주간 총거리만 렌더링)
 */
export async function createHallOfFameCardBlob(winner: HallOfFameWinner): Promise<Blob> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable');
  }

  // 1. 배경 그라데이션 (딥 네이비 + 상단 골드 글로우)
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.55, '#1e293b');
  bg.addColorStop(1, '#090d16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, 340, 40, width / 2, 340, 460);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.32)');
  glow.addColorStop(0.6, 'rgba(245, 158, 11, 0.08)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 2. 황금 이중 프레임
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 48);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.28)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 68, 68, width - 136, height - 136, 36);
  ctx.stroke();

  // 3. 상단 리그 & 주차 배지
  const leagueLabel = winner.league === 'doll' ? '🧸 솜뭉치 리그' : '🐶 강아지 리그';
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  drawRoundedRect(ctx, width / 2 - 210, 126, 420, 64, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.font = '700 28px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`HALL OF FAME · ${leagueLabel}`, width / 2, 168);

  // 4. 중앙 트로피 + 파트너 이모지 메달
  ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
  ctx.beginPath();
  ctx.arc(width / 2, 410, 158, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.font = '140px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText(winner.partner_emoji || '👑', width / 2, 458);

  ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText('👑', width / 2, 275);

  // 5. 타이틀 & 연속 왕관 배지
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 38px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(`${winner.week_label} 전국 산책왕 1위`, width / 2, 650);

  if (winner.consecutive_wins >= 2) {
    ctx.fillStyle = '#fbbf24';
    drawRoundedRect(ctx, width / 2 - 150, 678, 300, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 26px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText(`🔥 ${winner.consecutive_wins}주 연속 왕관`, width / 2, 713);
  }

  // 6. 우승자 이름 & 닉네임
  const nameY = winner.consecutive_wins >= 2 ? 810 : 765;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(winner.partner_name.slice(0, 14), width / 2, nameY);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 34px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(`보호자 ${winner.nickname.slice(0, 16)}`, width / 2, nameY + 58);

  // 7. 주간 누적 거리 하이라이트 카드
  const distBoxY = nameY + 110;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  drawRoundedRect(ctx, 160, distBoxY, width - 320, 170, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 26px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText('주간 누적 산책 거리', width / 2, distBoxY + 54);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 74px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(`${formatDistanceKm(winner.total_distance_m)} km`, width / 2, distBoxY + 138);

  // 8. 하단 브랜드 워터마크 (프라이버시 안심 문구 포함)
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 30px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText('🐾 강아지 산책왕 · 전국 무료 산책 랭킹', width / 2, height - 132);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 22px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText('집 주소·경로 저장 ZERO · 앱 설치 없이 링크로 바로 참여', width / 2, height - 92);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode Hall of Fame card PNG'));
          return;
        }
        resolve(blob);
      },
      'image/png',
      0.95
    );
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function shareOrDownloadHallOfFameCard(
  winner: HallOfFameWinner
): Promise<'shared' | 'downloaded'> {
  const blob = await createHallOfFameCardBlob(winner);
  const safeName = winner.partner_name.replace(/[^a-zA-Z0-9가-힣_-]/g, '').slice(0, 12) || 'winner';
  const fileName = `walkking-hof-${safeName}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  const shareData: ShareData = {
    title: `🏆 ${winner.week_label} 전국 산책왕 1위 — ${winner.partner_name}`,
    text: `${winner.partner_emoji} ${winner.partner_name} (${formatDistanceKm(winner.total_distance_m)}km) 전국 산책왕 1위 달성! 🐾`,
    files: [file],
  };

  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share(shareData);
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
