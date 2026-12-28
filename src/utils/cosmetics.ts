import { EquippedCosmetics } from '../types/database';
import { getLevelByDistanceM, type WalkKingLevel } from './levelSystem';

export interface FrameItem {
  id: string;
  name: string;
  priceLabel: string;
  priceKrw: number;
  unlockType: 'free' | 'rank_or_shop' | 'stamp_5' | 'event_newyear_2027' | 'shop_v13';
  ringClass: string;
  icon: string;
}

export interface TrailItem {
  id: string;
  name: string;
  priceLabel: string;
  priceKrw: number;
  unlockType: 'free' | 'shop_v13';
  fx: string;
}

export interface HatItem {
  id: string;
  name: string;
  priceLabel: string;
  priceKrw: number;
  unlockType: 'free' | 'shop_v13';
  badge: string;
}

export const FRAME_ITEMS: FrameItem[] = [
  {
    id: 'auto',
    name: '순위 자동 (1~3위 금/은/동)',
    priceLabel: '무료 기본',
    priceKrw: 0,
    unlockType: 'free',
    ringClass: 'ring-2 ring-slate-600',
    icon: '🏆',
  },
  {
    id: 'gold_crown',
    name: '골드 왕관 & 발바닥',
    priceLabel: '주간 1위 무료 / 2,000원 예정',
    priceKrw: 2000,
    unlockType: 'rank_or_shop',
    ringClass: 'ring-[3px] ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.75)]',
    icon: '👑',
  },
  {
    id: 'clover_mint',
    name: '행운 클로버 화관',
    priceLabel: '주 5회 완주 도장 무료 보상',
    priceKrw: 0,
    unlockType: 'stamp_5',
    ringClass: 'ring-[3px] ring-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.7)]',
    icon: '🍀',
  },
  {
    id: 'frame_newyear_2027',
    name: '2027 새해 해돋이 황금 프레임',
    priceLabel: '2027 신년 첫 주 1회 산책 0원 한정 보상',
    priceKrw: 0,
    unlockType: 'event_newyear_2027',
    ringClass: 'ring-[3px] ring-yellow-300 shadow-[0_0_16px_rgba(253,224,71,0.9)]',
    icon: '🌅',
  },
  {
    id: 'ribbon_plush',
    name: '솜뭉치 파스텔 리본',
    priceLabel: '1,500원 (v1.3 예정 · 무료 체험)',
    priceKrw: 1500,
    unlockType: 'shop_v13',
    ringClass: 'ring-[3px] ring-pink-400 shadow-[0_0_12px_rgba(244,114,182,0.7)]',
    icon: '🎀',
  },
];

export const TRAIL_ITEMS: TrailItem[] = [
  {
    id: 'none',
    name: '레벨 자동 발자국 (Lv.1~6 진화)',
    priceLabel: '무료 · 레벨업 시 자동 업그레이드',
    priceKrw: 0,
    unlockType: 'free',
    fx: '',
  },
  { id: 'sparkle', name: '반짝이 별가루', priceLabel: '1,500원 (v1.3 예정 · 무료 체험)', priceKrw: 1500, unlockType: 'shop_v13', fx: '✨' },
  { id: 'blossom', name: '봄바람 벚꽃잎', priceLabel: '2,000원 (v1.3 예정 · 무료 체험)', priceKrw: 2000, unlockType: 'shop_v13', fx: '🌸' },
  { id: 'heart', name: '솜뭉치 핑크하트', priceLabel: '1,500원 (v1.3 예정 · 무료 체험)', priceKrw: 1500, unlockType: 'shop_v13', fx: '💖' },
];

export const HAT_ITEMS: HatItem[] = [
  { id: 'none', name: '액세서리 없음', priceLabel: '무료 기본', priceKrw: 0, unlockType: 'free', badge: '' },
  { id: 'sunglasses', name: '힙합 선글라스', priceLabel: '1,000원 (v1.3 예정 · 무료 체험)', priceKrw: 1000, unlockType: 'shop_v13', badge: '🕶️' },
  { id: 'santa', name: '겨울 산타모자', priceLabel: '1,500원 (v1.3 예정 · 무료 체험)', priceKrw: 1500, unlockType: 'shop_v13', badge: '🎅' },
  { id: 'umbrella', name: '노란 우비·우산', priceLabel: '1,500원 (v1.3 예정 · 무료 체험)', priceKrw: 1500, unlockType: 'shop_v13', badge: '☔' },
];

const COSMETICS_STORAGE_KEY = 'walkking_cosmetics_v12';

export const DEFAULT_COSMETICS: EquippedCosmetics = {
  frame: 'auto',
  trail: 'none',
  hat: 'none',
};

export function loadEquippedCosmetics(): EquippedCosmetics {
  try {
    const raw = localStorage.getItem(COSMETICS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_COSMETICS };
    const parsed = JSON.parse(raw) as Partial<EquippedCosmetics>;
    return {
      frame: parsed.frame || 'auto',
      trail: parsed.trail || 'none',
      hat: parsed.hat || 'none',
    };
  } catch {
    return { ...DEFAULT_COSMETICS };
  }
}

export function saveEquippedCosmetics(next: EquippedCosmetics): void {
  try {
    localStorage.setItem(COSMETICS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * 트랙 맵 및 리스트 아바타 테두리 클래스 계산
 * - 장착 프레임이 'auto'가 아니면 장착 프레임 우선
 * - 'auto'인 경우 주간 1~3위 금/은/동 자동 프레임 적용
 */
export function getEffectiveFrameClass(rank: number, equippedFrame?: string): string {
  if (equippedFrame && equippedFrame !== 'auto') {
    const found = FRAME_ITEMS.find((f) => f.id === equippedFrame);
    if (found) return found.ringClass;
  }
  if (rank === 1) return 'ring-[3px] ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.75)]';
  if (rank === 2) return 'ring-[3px] ring-slate-300 shadow-[0_0_10px_rgba(226,232,240,0.6)]';
  if (rank === 3) return 'ring-[3px] ring-orange-400 shadow-[0_0_10px_rgba(251,146,60,0.6)]';
  return 'ring-2 ring-slate-600';
}

export function getTrailFx(trailId?: string): string {
  return TRAIL_ITEMS.find((t) => t.id === trailId)?.fx ?? '';
}

export interface EffectiveTrailResult {
  fx: string;
  label: string;
  glowClass: string;
  isLevelAuto: boolean;
  level: WalkKingLevel;
}

/**
 * 레벨 연동 자동 업그레이드 발자국 계산
 * - 장착 발자국이 'none'(기본)이면 누적/주간 거리 기반 계급(Lv.1~6)에 맞춰 자동 진화
 * - 상점 특별 발자국을 장착한 경우 해당 이펙트 우선 표시
 */
export function getEffectiveTrailFx(
  trailId?: string,
  distanceM: number = 0
): EffectiveTrailResult {
  const { current } = getLevelByDistanceM(distanceM);
  if (trailId && trailId !== 'none') {
    const found = TRAIL_ITEMS.find((t) => t.id === trailId);
    if (found && found.fx) {
      return {
        fx: found.fx,
        label: found.name,
        glowClass: 'drop-shadow-[0_0_6px_rgba(251,191,36,0.85)]',
        isLevelAuto: false,
        level: current,
      };
    }
  }
  return {
    fx: current.trailIcon,
    label: `Lv.${current.lv} ${current.trailName}`,
    glowClass: current.trailGlowClass,
    isLevelAuto: true,
    level: current,
  };
}

export function getHatBadge(hatId?: string): string {
  return HAT_ITEMS.find((h) => h.id === hatId)?.badge ?? '';
}

export function getRankBadgeText(rank: number): string {
  if (rank === 1) return '👑';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return String(rank);
}
