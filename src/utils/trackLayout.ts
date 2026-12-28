import type { LeaderboardEntry } from '../types/database';

/**
 * 랭킹 가상 일러스트 S자 트랙 레이아웃 유틸 (v1.3.1)
 * - 실제 지도/GPS 좌표 미사용 (Zero Location Leak 100%)
 * - 360x400 세로 확장 3단 S자 큐빅 베지어 트랙
 * - 아바타 간 최소 이격 거리(기본 46px) 자동 충돌 회피 분산 배치
 * - 아바타 뒤 3~4스텝 발자국 잔상 트레일 좌표·크기·투명도·진행각도 산출
 */

export const TRACK_VIEWBOX_WIDTH = 360;
export const TRACK_VIEWBOX_HEIGHT = 400;
export const DEFAULT_MIN_SEPARATION_PX = 46;

interface CubicSegment {
  p0: [number, number];
  c1: [number, number];
  c2: [number, number];
  p1: [number, number];
}

// 3단 S자 트랙 (하단 출발 -> 우측 커브 -> 중앙 -> 좌측 커브 -> 상단 완주)
const TRACK_SEGMENTS: CubicSegment[] = [
  {
    p0: [54, 344],
    c1: [170, 344],
    c2: [306, 336],
    p1: [306, 266],
  },
  {
    p0: [306, 266],
    c1: [306, 198],
    c2: [54, 224],
    p1: [54, 152],
  },
  {
    p0: [54, 152],
    c1: [54, 82],
    c2: [188, 60],
    p1: [306, 56],
  },
];

export const TRACK_SVG_PATH =
  'M 54 344 C 170 344, 306 336, 306 266 C 306 198, 54 224, 54 152 C 54 82, 188 60, 306 56';

export interface TrackPoint {
  x: number;
  y: number;
  xPct: number;
  yPct: number;
  /** 진행 방향 단위 벡터 */
  tx: number;
  ty: number;
  /** 트랙 수직(법선) 단위 벡터 */
  nx: number;
  ny: number;
  /** 진행 각도 (deg) */
  angleDeg: number;
}

export interface TrackRunnerLayout {
  entry: LeaderboardEntry;
  isMe: boolean;
  progressT: number;
  /** 트랙 중심선 원래 좌표 */
  baseX: number;
  baseY: number;
  baseXPct: number;
  baseYPct: number;
  /** 충돌 회피 분산 후 최종 배치 좌표 */
  x: number;
  y: number;
  xPct: number;
  yPct: number;
  angleDeg: number;
  /** 중심선에서 이동한 거리 (px) */
  dispersionPx: number;
}

export interface TrackLayoutOptions {
  minSeparationPx?: number;
  maxIterations?: number;
}

export interface TrailStep {
  stepIndex: number;
  t: number;
  x: number;
  y: number;
  xPct: number;
  yPct: number;
  angleDeg: number;
  sizePx: number;
  opacity: number;
  delayMs: number;
}

export interface TrailStepOptions {
  stepCount?: 3 | 4;
  /** 충돌 회피 분산 오프셋 (finalX - baseX, finalY - baseY) */
  offsetX?: number;
  offsetY?: number;
}

const TRAIL_T_OFFSETS = [0.032, 0.066, 0.102, 0.140] as const;
const TRAIL_SIZES_PX = [16, 14, 12, 10] as const;
const TRAIL_OPACITIES = [0.95, 0.65, 0.40, 0.20] as const;
const TRAIL_DISPERSION_BLEND = [0.72, 0.48, 0.28, 0.12] as const;
const TRAIL_DELAYS_MS = [0, 180, 360, 540] as const;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function evalCubic(seg: CubicSegment, u: number): { x: number; y: number; dx: number; dy: number } {
  const mt = 1 - u;
  const mt2 = mt * mt;
  const u2 = u * u;

  const x =
    mt2 * mt * seg.p0[0] +
    3 * mt2 * u * seg.c1[0] +
    3 * mt * u2 * seg.c2[0] +
    u2 * u * seg.p1[0];

  const y =
    mt2 * mt * seg.p0[1] +
    3 * mt2 * u * seg.c1[1] +
    3 * mt * u2 * seg.c2[1] +
    u2 * u * seg.p1[1];

  const dx =
    3 * mt2 * (seg.c1[0] - seg.p0[0]) +
    6 * mt * u * (seg.c2[0] - seg.c1[0]) +
    3 * u2 * (seg.p1[0] - seg.c2[0]);

  const dy =
    3 * mt2 * (seg.c1[1] - seg.p0[1]) +
    6 * mt * u * (seg.c2[1] - seg.c1[1]) +
    3 * u2 * (seg.p1[1] - seg.c2[1]);

  return { x, y, dx, dy };
}

/**
 * 정규화 진행률 t (0~1)에 해당하는 트랙 좌표, 접선/법선 벡터, 각도를 반환
 */
export function getTrackPointAtProgress(t: number): TrackPoint {
  const clampedT = clamp(t, 0, 1);
  const segCount = TRACK_SEGMENTS.length;
  const scaled = clampedT * segCount;
  const segIdx = Math.min(segCount - 1, Math.floor(scaled));
  const localU = segIdx === segCount - 1 && clampedT >= 1 ? 1 : scaled - segIdx;

  const { x, y, dx, dy } = evalCubic(TRACK_SEGMENTS[segIdx], localU);
  const len = Math.hypot(dx, dy) || 1;
  const tx = dx / len;
  const ty = dy / len;
  const nx = -ty;
  const ny = tx;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  return {
    x,
    y,
    xPct: (x / TRACK_VIEWBOX_WIDTH) * 100,
    yPct: (y / TRACK_VIEWBOX_HEIGHT) * 100,
    tx,
    ty,
    nx,
    ny,
    angleDeg,
  };
}

/**
 * 주간 산책 거리(m)와 목표 거리(m)를 기반으로 트랙 진행률과 기본 좌표를 산출
 */
export function getTrackPointForDistance(
  distanceM: number,
  goalDistanceM: number
): TrackPoint & { progressT: number } {
  const safeGoal = Math.max(1000, goalDistanceM);
  const progressT = clamp(distanceM / safeGoal, 0.03, 0.99);
  return {
    ...getTrackPointAtProgress(progressT),
    progressT,
  };
}

/**
 * 아바타 뒤로 3~4개의 발자국 잔상 좌표·크기·투명도·진행각도를 산출 (v1.3.1 3-A 확정안)
 * - 출발선(0km, t <= 0.03) 부근에서는 음수 좌표로 벗어나지 않도록 0 이상으로 안전 클램핑
 * - 중복 중첩 발자국을 방지하고, 충돌 회피로 분산된 아바타 발끝에서 트랙 중심으로 자연스럽게 이어지도록 보간
 */
export function getTrailSteps(
  progressT: number,
  options: TrailStepOptions = {}
): TrailStep[] {
  const stepCount = options.stepCount ?? 4;
  const offsetX = options.offsetX ?? 0;
  const offsetY = options.offsetY ?? 0;
  const clampedProgress = clamp(progressT, 0, 1);

  const steps: TrailStep[] = [];
  let prevClampedT = clampedProgress;

  for (let i = 0; i < stepCount; i++) {
    const rawT = clampedProgress - TRAIL_T_OFFSETS[i];
    const stepT = clamp(rawT, 0.004, 1);

    // 출발선(0km)에서 이전 스텝과 완전히 같은 점에 겹치는 잔여 스텝은 생략 (최소 1스텝은 보장)
    if (i > 0 && Math.abs(prevClampedT - stepT) < 0.004) {
      break;
    }
    prevClampedT = stepT;

    const pt = getTrackPointAtProgress(stepT);
    const blend = TRAIL_DISPERSION_BLEND[i];
    // 발자국 좌우 미세 교차(왼발/오른발 느낌) + 분산 오프셋 자연 감쇠
    const footStridePx = (i % 2 === 0 ? 1 : -1) * 3.5;

    const x = clamp(
      pt.x + offsetX * blend + pt.nx * footStridePx,
      10,
      TRACK_VIEWBOX_WIDTH - 10
    );
    const y = clamp(
      pt.y + offsetY * blend + pt.ny * footStridePx,
      12,
      TRACK_VIEWBOX_HEIGHT - 12
    );

    steps.push({
      stepIndex: i,
      t: stepT,
      x,
      y,
      xPct: (x / TRACK_VIEWBOX_WIDTH) * 100,
      yPct: (y / TRACK_VIEWBOX_HEIGHT) * 100,
      angleDeg: pt.angleDeg,
      sizePx: TRAIL_SIZES_PX[i],
      opacity: TRAIL_OPACITIES[i],
      delayMs: TRAIL_DELAYS_MS[i],
    });
  }

  return steps;
}

/**
 * 아바타 간 최소 이격 거리(minSeparationPx)를 보장하는 자동 충돌 회피 분산 배치 계산
 * - 인접/동일 거리 참가자가 겹치지 않도록 법선+반발력 반복 완화 수행
 * - 내 캐릭터(isMe)는 트랙 중심선에 더 가깝게 고정하고, 주변 라이벌이 자연스럽게 양옆으로 비켜 배치
 */
export function computeTrackLayout(
  entries: LeaderboardEntry[],
  myUserId: string,
  goalDistanceM: number,
  options: TrackLayoutOptions = {}
): TrackRunnerLayout[] {
  const minSep = options.minSeparationPx ?? DEFAULT_MIN_SEPARATION_PX;
  const maxIter = options.maxIterations ?? 28;

  const padX = 36;
  const padTop = 44;
  const padBottom = 48;
  const minX = padX;
  const maxX = TRACK_VIEWBOX_WIDTH - padX;
  const minY = padTop;
  const maxY = TRACK_VIEWBOX_HEIGHT - padBottom;

  const nodes = entries.map((entry, idx) => {
    const isMe = entry.user_id === myUserId;
    const pt = getTrackPointForDistance(entry.total_distance_m, goalDistanceM);
    return {
      entry,
      isMe,
      idx,
      progressT: pt.progressT,
      baseX: pt.x,
      baseY: pt.y,
      x: pt.x,
      y: pt.y,
      nx: pt.nx,
      ny: pt.ny,
      tx: pt.tx,
      ty: pt.ty,
      angleDeg: pt.angleDeg,
    };
  });

  // 반복 반발력 기반 충돌 회피
  for (let iter = 0; iter < maxIter; iter++) {
    let anyOverlap = false;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);

        if (dist < minSep) {
          anyOverlap = true;

          // 동일 좌표 또는 초근접 시 트랙 법선 + 미세 접선 방향으로 결정적 분산
          if (dist < 0.5) {
            const sign = (i + j) % 2 === 0 ? 1 : -1;
            dx = a.nx * sign + a.tx * 0.28 * sign;
            dy = a.ny * sign + a.ty * 0.28 * sign;
            dist = Math.hypot(dx, dy) || 1;
          }

          const ux = dx / dist;
          const uy = dy / dist;
          const push = (minSep - dist) * 0.58 + 0.6;

          // 내 캐릭터(isMe)는 이동 비율을 낮춰 트랙 중심선에 가깝게 유지
          const weightA = a.isMe ? 0.3 : b.isMe ? 0.7 : 0.5;
          const weightB = 1 - weightA;

          a.x = clamp(a.x - ux * push * weightA, minX, maxX);
          a.y = clamp(a.y - uy * push * weightA, minY, maxY);
          b.x = clamp(b.x + ux * push * weightB, minX, maxX);
          b.y = clamp(b.y + uy * push * weightB, minY, maxY);
        }
      }
    }

    if (!anyOverlap) break;
  }

  return nodes.map((n) => ({
    entry: n.entry,
    isMe: n.isMe,
    progressT: n.progressT,
    baseX: n.baseX,
    baseY: n.baseY,
    baseXPct: (n.baseX / TRACK_VIEWBOX_WIDTH) * 100,
    baseYPct: (n.baseY / TRACK_VIEWBOX_HEIGHT) * 100,
    x: n.x,
    y: n.y,
    xPct: (n.x / TRACK_VIEWBOX_WIDTH) * 100,
    yPct: (n.y / TRACK_VIEWBOX_HEIGHT) * 100,
    angleDeg: n.angleDeg,
    dispersionPx: Math.hypot(n.x - n.baseX, n.y - n.baseY),
  }));
}
