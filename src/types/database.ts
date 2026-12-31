export type LeagueType = 'dog' | 'doll';

export interface Region {
  code: string;
  name: string;
  district: string;
  city: string;
  is_active: boolean;
}

export interface EquippedCosmetics {
  frame: string; // 'auto' | 'gold_crown' | 'ribbon_plush' | 'clover_mint'
  trail: string; // 'none' | 'sparkle' | 'blossom' | 'heart'
  hat: string;   // 'none' | 'sunglasses' | 'santa' | 'umbrella'
}

export interface Profile {
  id: string;
  nickname: string;
  region_code: string;
  region_name: string;
  is_admin: boolean;
  equipped_frame?: string;
  equipped_trail?: string;
  equipped_hat?: string;
  referral_source?: string | null;
  created_at: string;
  avatar_url?: string | null;
}

export interface Partner {
  id: string;
  user_id: string;
  name: string;
  breed: string;
  league: LeagueType;
  emoji: string;
  is_primary: boolean;
  created_at: string;
}

export interface PartnerLifetimeStat {
  partner_id: string;
  total_distance_m: number;
  total_walk_count: number;
  weekly_walk_count: number;
}

export interface WeeklyTrackGoal {
  region_code: string;
  course_title: string;
  goal_distance_m: number;
  start_label: string;
  mid_label: string;
  finish_label: string;
}

/**
 * Zero Location Leak 원칙:
 * walks 테이블과 타입에는 위도/경도/이동경로(polyline) 컬럼을 절대 포함하지 않습니다.
 */
export interface WalkRecord {
  id: string;
  user_id: string;
  partner_id: string;
  co_partner_ids?: string[];
  partner_name?: string;
  co_partner_names?: string[];
  partner_emoji?: string;
  league: LeagueType;
  region_code: string;
  distance_m: number;
  duration_sec: number;
  avg_speed_kmh: number;
  started_at: string;
  ended_at: string;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  nickname: string;
  partner_name: string;
  partner_emoji: string;
  avatar_url?: string | null;
  breed: string;
  region_code: string;
  region_name: string;
  league: LeagueType;
  total_distance_m: number;
  lifetime_distance_m?: number;
  walk_count: number;
  consecutive_wins: number;
  equipped_frame?: string;
  equipped_trail?: string;
  equipped_hat?: string;
  cheer_count?: number;
  cheered_by_me?: boolean;
  is_me?: boolean;
}

export interface HallOfFameWinner {
  week_label: string;
  region_name: string;
  league: LeagueType;
  nickname: string;
  partner_name: string;
  partner_emoji: string;
  total_distance_m: number;
  consecutive_wins: number;
}

export interface Sponsor {
  id: string;
  region_code: string;
  shop_name: string;
  category: string;
  benefit_text: string;
  naver_map_url: string;
  is_active: boolean;
  starts_at: string;
  ends_at: string;
}

export interface AbuseReport {
  id: string;
  reporter_id: string;
  target_user_id: string;
  target_nickname?: string;
  walk_id?: string | null;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  created_at: string;
}

export interface RegionRequest {
  id: string;
  region_name: string;
  district_name: string;
  request_count: number;
  status: 'pending' | 'opened';
  updated_at: string;
}

export interface PendingWalkDraft {
  partnerId: string;
  coPartnerIds?: string[];
  partnerName: string;
  coPartnerNames?: string[];
  partnerEmoji: string;
  league: LeagueType;
  distanceM: number;
  durationSec: number;
  startedAt: string;
  endedAt: string;
}
