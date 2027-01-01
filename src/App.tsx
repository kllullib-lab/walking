import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes, Navigate } from 'react-router-dom';
import { Footprints, Trophy, User, Shield, Sparkles } from 'lucide-react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WalkPage } from './pages/WalkPage';
import { ResultPage } from './pages/ResultPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ActivityPage } from './pages/ActivityPage';
import { ShopPage } from './pages/ShopPage';
import { AdminPage } from './pages/AdminPage';
import { LoginPage } from './pages/LoginPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { PartnerModal } from './components/PartnerModal';
import { SettingsModal } from './components/SettingsModal';
import { InstallPwaBanner } from './components/InstallPwaBanner';
import { InAppBrowserBanner } from './components/InAppBrowserBanner';
import { GuestLoginModal } from './components/GuestLoginModal';
import { DISTRICT_ALL_CODE, ILSANDONG_REGIONS } from './constants/regions';
import { getAuthCallbackUrl, isDemoMode, supabase } from './lib/supabase';
import {
  applyUiThemeToDocument,
  getNextUiTheme,
  getStoredUiTheme,
  saveUiTheme,
  type UiThemeMode,
} from './utils/uiTheme';
import { INITIAL_DEMO_DATA } from './lib/mockMode';
import { loadEquippedCosmetics, saveEquippedCosmetics } from './utils/cosmetics';
import { computeMonthlyWalkDistanceM } from './utils/monthlyTheme';
import { captureEntrySession, markNewYearWelcomeShown, NEW_YEAR_WELCOME_MESSAGE, shouldShowNewYearWelcome , getStoredEntryRef, resolveInitialReferralSource } from './utils/referral';
import type {
  AbuseReport,
  EquippedCosmetics,
  LeaderboardEntry,
  LeagueType,
  Partner,
  PendingWalkDraft,
  Profile,
  RegionRequest,
  Sponsor,
  WalkRecord,
} from './types/database';

const GUEST_PROFILE: Profile = {
  id: 'guest-viewer',
  nickname: '전국 산책 구경꾼',
  region_code: 'ALL',
  region_name: '전국',
  is_admin: false,
  equipped_frame: 'auto',
  equipped_trail: 'none',
  equipped_hat: 'none',
  created_at: new Date().toISOString(),
};

const FALLBACK_PARTNER: Partner = {
  id: 'onboarding-placeholder',
  user_id: '',
  name: '내 강아지',
  breed: '파트너 등록 필요',
  league: 'dog',
  emoji: '🐶',
  is_primary: true,
  created_at: new Date().toISOString(),
};

export const App: React.FC = () => {
  const [authLoading, setAuthLoading] = useState<boolean>(!isDemoMode && Boolean(supabase));
  const [signedIn, setSignedIn] = useState<boolean>(isDemoMode);
  const [isAnonymousUser, setIsAnonymousUser] = useState<boolean>(false);
  const [uiTheme, setUiTheme] = useState<UiThemeMode>(() => getStoredUiTheme());
  const [profile, setProfile] = useState<Profile>(isDemoMode ? INITIAL_DEMO_DATA.profile : GUEST_PROFILE);
  const [partners, setPartners] = useState<Partner[]>(isDemoMode ? INITIAL_DEMO_DATA.partners : []);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(
    isDemoMode ? INITIAL_DEMO_DATA.partners[0].id : ''
  );
  const [walks, setWalks] = useState<WalkRecord[]>(isDemoMode ? INITIAL_DEMO_DATA.walks : []);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(
    isDemoMode ? INITIAL_DEMO_DATA.leaderboard : []
  );
  const [sponsors, setSponsors] = useState<Sponsor[]>(isDemoMode ? INITIAL_DEMO_DATA.sponsors : []);
  const [reports, setReports] = useState<AbuseReport[]>(isDemoMode ? INITIAL_DEMO_DATA.reports : []);
  const [regionRequests, setRegionRequests] = useState<RegionRequest[]>(
    isDemoMode ? INITIAL_DEMO_DATA.regionRequests : []
  );
  const [pendingDraft, setPendingDraft] = useState<PendingWalkDraft | null>(null);
  const [cosmetics, setCosmetics] = useState<EquippedCosmetics>(() => loadEquippedCosmetics());

  // 초기 빈 동네 방지: 일산동구 전체 통합 랭킹을 기본 뷰로 노출
  const [selectedRegionCode, setSelectedRegionCode] = useState<string>(DISTRICT_ALL_CODE);
  const [selectedLeague, setSelectedLeague] = useState<LeagueType>('dog');
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [guestLoginPrompt, setGuestLoginPrompt] = useState<string | null>(null);
  const [entryToast, setEntryToast] = useState<string | null>(null);

  useEffect(() => {
    applyUiThemeToDocument(uiTheme);
    saveUiTheme(uiTheme);
  }, [uiTheme]);

  useEffect(() => {
    const parsed = captureEntrySession(window.location.search);
    if (shouldShowNewYearWelcome(parsed.event)) {
      setEntryToast(NEW_YEAR_WELCOME_MESSAGE);
      markNewYearWelcomeShown();
      const timer = window.setTimeout(() => setEntryToast(null), 6000);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const isGuest = !isDemoMode && !signedIn;

  const requireLogin = useCallback(
    (reason: string): boolean => {
      if (!isGuest) return true;
      setGuestLoginPrompt(reason);
      return false;
    },
    [isGuest]
  );

  // v1.2.4 비로그인 게스트용 공개 일산동구 트랙·랭킹·스폰서 선노출 로딩
  const hydratePublicGuestData = useCallback(async () => {
    if (!supabase) return;
    try {
      const [dogLbRes, dollLbRes, sponsorRes, reqRes] = await Promise.all([
        supabase.rpc('get_weekly_leaderboard', {
          p_region_code: DISTRICT_ALL_CODE,
          p_league: 'dog',
          p_limit: 50,
        }),
        supabase.rpc('get_weekly_leaderboard', {
          p_region_code: DISTRICT_ALL_CODE,
          p_league: 'doll',
          p_limit: 50,
        }),
        supabase.from('local_sponsors').select('*').order('created_at', { ascending: false }),
        supabase.from('region_open_requests').select('*').order('request_count', { ascending: false }),
      ]);
      const mergedLb: LeaderboardEntry[] = [
        ...((dogLbRes.data || []) as LeaderboardEntry[]),
        ...((dollLbRes.data || []) as LeaderboardEntry[]),
      ].map((row) => ({
        ...row,
        rank: Number(row.rank),
        total_distance_m: Number(row.total_distance_m),
        lifetime_distance_m: row.lifetime_distance_m != null ? Number(row.lifetime_distance_m) : Number(row.total_distance_m),
        walk_count: Number(row.walk_count),
        cheer_count: Number(row.cheer_count ?? 0),
        cheered_by_me: Boolean(row.cheered_by_me),
        is_me: false,
      }));
      setLeaderboard(mergedLb);
      if (sponsorRes.data) setSponsors(sponsorRes.data as Sponsor[]);
      if (reqRes.data) setRegionRequests(reqRes.data as RegionRequest[]);
    } catch {
      // 공개 데이터 조회 실패 시 빈 트랙 표시
    }
  }, []);

  // v1.2.3 실환경 Supabase 초기 데이터 로딩 (프로필·파트너·산책·랭킹·스폰서)
  const hydrateSupabaseUser = useCallback(async (user: SupabaseUser) => {
    if (!supabase) return;

    try {
      // 1. 프로필 조회 (최초 카카오 로그인 시 기본 프로필 자동 생성)
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      let activeProfile: Profile;
      if (existingProfile) {
        const matchedRegion = ILSANDONG_REGIONS.find((r) => r.code === existingProfile.region_code);
        activeProfile = {
          id: existingProfile.id,
          nickname: existingProfile.nickname || '산책왕',
          region_code: existingProfile.region_code || '4128510400',
          region_name: matchedRegion ? matchedRegion.name : '전국',
          is_admin: Boolean(existingProfile.is_admin),
          equipped_frame: existingProfile.equipped_frame || 'auto',
          equipped_trail: existingProfile.equipped_trail || 'none',
          equipped_hat: existingProfile.equipped_hat || 'none',
          referral_source: existingProfile.referral_source ?? null,
          avatar_url: existingProfile.avatar_url ?? null,
          created_at: existingProfile.created_at || new Date().toISOString(),
        };
      } else {
        const defaultNick =
          (user.user_metadata?.name as string | undefined) ||
          (user.user_metadata?.full_name as string | undefined) ||
          `산책왕${user.id.slice(0, 4)}`;
        const defaultRegionCode = '4128510400'; // 장항2동
        const initialReferral = resolveInitialReferralSource(null, getStoredEntryRef());
        const basePayload: {
          id: string;
          nickname: string;
          region_code: string;
          referral_source?: string;
        } = {
          id: user.id,
          nickname: defaultNick,
          region_code: defaultRegionCode,
        };
        const payload = initialReferral
          ? { ...basePayload, referral_source: initialReferral }
          : basePayload;
        const { error: upsertErr } = await supabase.from('profiles').upsert(payload);
        if (upsertErr && initialReferral) {
          // SQL 009 미적용 환경에서도 로그인·가입이 중단되지 않도록 안전 폴백
          await supabase.from('profiles').upsert(basePayload);
        }
        activeProfile = {
          id: user.id,
          nickname: defaultNick,
          region_code: defaultRegionCode,
          region_name: '전국',
          is_admin: false,
          equipped_frame: 'auto',
          equipped_trail: 'none',
          equipped_hat: 'none',
          referral_source: initialReferral,
          created_at: new Date().toISOString(),
        };
      }
      setProfile(activeProfile);
      const syncedCosmetics: EquippedCosmetics = {
        frame: activeProfile.equipped_frame || 'auto',
        trail: activeProfile.equipped_trail || 'none',
        hat: activeProfile.equipped_hat || 'none',
      };
      setCosmetics(syncedCosmetics);
      saveEquippedCosmetics(syncedCosmetics);

      // 2. 내 파트너 목록 조회 (0마리면 신규 온보딩 모달 자동 오픈)
      const { data: partnerRows } = await supabase
        .from('partners')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      const loadedPartners = (partnerRows || []) as Partner[];
      setPartners(loadedPartners);
      if (loadedPartners.length > 0) {
        setSelectedPartnerId(loadedPartners[0].id);
      } else {
        setSelectedPartnerId('');
        setPartnerModalOpen(true);
      }

      // 3. 내 최근 산책 기록 조회
      const { data: walkRows } = await supabase
        .from('walks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100);

      const partnerMap = new Map(loadedPartners.map((p) => [p.id, p]));
      const loadedWalks: WalkRecord[] = ((walkRows || []) as WalkRecord[]).map((w) => {
        const mainP = partnerMap.get(w.partner_id);
        return {
          ...w,
          partner_name: w.partner_name || mainP?.name || '산책친구',
          partner_emoji: w.partner_emoji || mainP?.emoji || (w.league === 'doll' ? '🧸' : '🐶'),
        };
      });
      setWalks(loadedWalks);

      // 4. 주간 리더보드 (강아지 + 솜뭉치 통합 조회)
      const [dogLbRes, dollLbRes, sponsorRes, reqRes] = await Promise.all([
        supabase.rpc('get_weekly_leaderboard', {
          p_region_code: DISTRICT_ALL_CODE,
          p_league: 'dog',
          p_limit: 50,
        }),
        supabase.rpc('get_weekly_leaderboard', {
          p_region_code: DISTRICT_ALL_CODE,
          p_league: 'doll',
          p_limit: 50,
        }),
        supabase.from('local_sponsors').select('*').order('created_at', { ascending: false }),
        supabase.from('region_open_requests').select('*').order('request_count', { ascending: false }),
      ]);

      const mergedLb: LeaderboardEntry[] = [
        ...((dogLbRes.data || []) as LeaderboardEntry[]),
        ...((dollLbRes.data || []) as LeaderboardEntry[]),
      ].map((row) => ({
        ...row,
        rank: Number(row.rank),
        total_distance_m: Number(row.total_distance_m),
        lifetime_distance_m: row.lifetime_distance_m != null ? Number(row.lifetime_distance_m) : Number(row.total_distance_m),
        walk_count: Number(row.walk_count),
        cheer_count: Number(row.cheer_count ?? 0),
        cheered_by_me: Boolean(row.cheered_by_me),
        is_me: row.user_id === user.id,
      }));
      setLeaderboard(mergedLb);
      if (sponsorRes.data) setSponsors(sponsorRes.data as Sponsor[]);
      if (reqRes.data) setRegionRequests(reqRes.data as RegionRequest[]);

      if (activeProfile.is_admin) {
        const { data: repRows } = await supabase
          .from('abuse_reports')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);
        if (repRows) setReports(repRows as AbuseReport[]);
      }
    } catch {
      // 네트워크 일시 오류 시 빈 상태 유지 (크래시 방지)
    }
  }, []);

  // v1.2.3 실환경 Supabase Auth 세션 복구 및 OAuth 콜백 구독
  useEffect(() => {
    if (isDemoMode || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      if (!mounted) return;
      if (error) {
        setEntryToast(`로그인 세션 확인 오류: ${error.message}`);
      }
      if (session?.user) {
        await hydrateSupabaseUser(session.user);
        if (mounted) {
          setIsAnonymousUser(Boolean(session.user.is_anonymous));
          setSignedIn(true);
        }
      } else {
        setIsAnonymousUser(false);
        setSignedIn(false);
        setProfile(GUEST_PROFILE);
        await hydratePublicGuestData();
      }
      if (mounted) setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        void hydrateSupabaseUser(session.user).then(() => {
          if (mounted) {
            setIsAnonymousUser(Boolean(session.user.is_anonymous));
            setSignedIn(true);
          }
        });
      } else {
        setIsAnonymousUser(false);
        setSignedIn(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrateSupabaseUser, hydratePublicGuestData]);

  const selectedPartner = useMemo(
    () => partners.find((p) => p.id === selectedPartnerId) || partners[0] || FALLBACK_PARTNER,
    [partners, selectedPartnerId]
  );

  const myLifetimeDistanceM = useMemo(
    () => walks.reduce((sum, w) => sum + w.distance_m, 0),
    [walks]
  );
  const myMonthlyDistanceM = useMemo(
    () => computeMonthlyWalkDistanceM(walks),
    [walks]
  );

  const myWeeklyDistanceM = useMemo(() => {
    const mine = leaderboard.find(
      (e) => e.user_id === profile.id && e.league === selectedPartner.league
    );
    return mine ? mine.total_distance_m : 0;
  }, [leaderboard, profile.id, selectedPartner.league]);

  const myCurrentRank = useMemo(() => {
    const sorted = leaderboard
      .filter((e) => e.league === selectedLeague)
      .sort((a, b) => b.total_distance_m - a.total_distance_m);
    const idx = sorted.findIndex((e) => e.user_id === profile.id);
    return idx >= 0 ? idx + 1 : 99;
  }, [leaderboard, profile.id, selectedLeague]);

  const handleUpdateCosmetics = (next: EquippedCosmetics) => {
    if (!requireLogin('꾸미기를 저장하려면 1초 로그인이 필요해요 ✨')) return;
    setCosmetics(next);
    saveEquippedCosmetics(next);
    if (supabase && !isDemoMode) {
      void supabase
        .from('profiles')
        .update({
          equipped_frame: next.frame,
          equipped_trail: next.trail,
          equipped_hat: next.hat,
        })
        .eq('id', profile.id);
    }
  };

  const handleSaveWalk = async (draft: PendingWalkDraft) => {
    if (!requireLogin('산책 기록을 동네 랭킹에 올리려면 1초 로그인이 필요해요 🐾')) return;
    const avgSpeed = Number(((draft.distanceM / Math.max(1, draft.durationSec)) * 3.6).toFixed(2));
    const coPartnerIds = draft.coPartnerIds ?? [];
    let savedWalkId = `walk-${Date.now()}`;

    if (supabase && !isDemoMode) {
      const { data: insertedWalk } = await supabase
        .from('walks')
        .insert({
          user_id: profile.id,
          partner_id: draft.partnerId,
          co_partner_ids: coPartnerIds,
          league: draft.league,
          region_code: profile.region_code,
          distance_m: draft.distanceM,
          duration_sec: draft.durationSec,
          avg_speed_kmh: avgSpeed,
          started_at: draft.startedAt,
          ended_at: draft.endedAt,
        })
        .select('id')
        .single();
      if (insertedWalk?.id) {
        savedWalkId = insertedWalk.id as string;
      }
    }

    const newWalk: WalkRecord = {
      id: savedWalkId,
      user_id: profile.id,
      partner_id: draft.partnerId,
      co_partner_ids: coPartnerIds,
      partner_name: draft.partnerName,
      co_partner_names: draft.coPartnerNames,
      partner_emoji: draft.partnerEmoji,
      league: draft.league,
      region_code: profile.region_code,
      distance_m: draft.distanceM,
      duration_sec: draft.durationSec,
      avg_speed_kmh: avgSpeed,
      started_at: draft.startedAt,
      ended_at: draft.endedAt,
      created_at: new Date().toISOString(),
    };

    setWalks((prev) => [newWalk, ...prev]);
    setLeaderboard((prev) => {
      const exists = prev.some((e) => e.user_id === profile.id && e.league === draft.league);
      if (exists) {
        return prev.map((e) =>
          e.user_id === profile.id && e.league === draft.league
            ? {
                ...e,
                partner_name: draft.partnerName,
                partner_emoji: draft.partnerEmoji,
                total_distance_m: e.total_distance_m + draft.distanceM,
                walk_count: e.walk_count + 1,
              }
            : e
        );
      }
      return [
        ...prev,
        {
          rank: prev.length + 1,
          user_id: profile.id,
          nickname: profile.nickname,
          partner_name: draft.partnerName,
          partner_emoji: draft.partnerEmoji,
          breed: selectedPartner.breed,
          region_code: profile.region_code,
          region_name: profile.region_name,
          league: draft.league,
          total_distance_m: draft.distanceM,
          walk_count: 1,
          consecutive_wins: 0,
          is_me: true,
        },
      ];
    });
    setPendingDraft(null);
  };

  // Demo Mode 전용: 트랙 맵에서 버튼 1클릭으로 +1.5km 전진 및 순위 역전 체험
  const handleQuickSimulateWalk = () => {
    const stepM = 1500;
    const nowIso = new Date().toISOString();
    setLeaderboard((prev) =>
      prev.map((e) =>
        e.user_id === profile.id && e.league === selectedLeague
          ? { ...e, total_distance_m: e.total_distance_m + stepM, walk_count: e.walk_count + 1 }
          : e
      )
    );
    setWalks((prev) => [
      {
        id: `walk-sim-${Date.now()}`,
        user_id: profile.id,
        partner_id: selectedPartner.id,
        co_partner_ids: [],
        partner_name: selectedPartner.name,
        partner_emoji: selectedPartner.emoji,
        league: selectedLeague,
        region_code: profile.region_code,
        distance_m: stepM,
        duration_sec: 1200,
        avg_speed_kmh: 4.5,
        started_at: nowIso,
        ended_at: nowIso,
        created_at: nowIso,
      },
      ...prev,
    ]);
  };

  const handleDeleteWalk = async (walkId: string) => {
    const target = walks.find((w) => w.id === walkId);
    if (supabase && !isDemoMode) {
      await supabase.from('walks').delete().eq('id', walkId);
    }
    setWalks((prev) => prev.filter((w) => w.id !== walkId));
    if (target) {
      setLeaderboard((prev) =>
        prev.map((e) =>
          e.user_id === profile.id && e.league === target.league
            ? {
                ...e,
                total_distance_m: Math.max(0, e.total_distance_m - target.distance_m),
                walk_count: Math.max(0, e.walk_count - 1),
              }
            : e
        )
      );
    }
  };

  const handleAddPartner = async (input: {
    name: string;
    breed: string;
    league: LeagueType;
    emoji: string;
  }) => {
    let created: Partner = {
      id: `partner-${Date.now()}`,
      user_id: profile.id,
      name: input.name,
      breed: input.breed,
      league: input.league,
      emoji: input.emoji,
      is_primary: partners.length === 0,
      created_at: new Date().toISOString(),
    };

    if (supabase && !isDemoMode) {
      await supabase.from('profiles').upsert({ id: profile.id, nickname: profile.nickname, region_code: profile.region_code });
      const { data: insertedPartner, error: partnerErr } = await supabase
        .from('partners')
        .insert({
          user_id: profile.id,
          name: input.name,
          breed: input.breed,
          league: input.league,
          emoji: input.emoji,
          is_primary: partners.length === 0,
        })
        .select('*')
        .single();
      if (partnerErr) {
        setEntryToast(`파트너 저장 실패: ${partnerErr.message}`);
        throw partnerErr;
      }
      if (insertedPartner) {
        created = insertedPartner as Partner;
      }
    }

    setPartners((prev) => [...prev, created]);
    if (partners.length === 0) {
      setSelectedPartnerId(created.id);
    }
  };

  const handleRenamePartner = async (partnerId: string, name: string) => {
    if (supabase && !isDemoMode) {
      const { error } = await supabase.from('partners').update({ name }).eq('id', partnerId);
      if (error) { setEntryToast(`이름 수정 실패: ${error.message}`); return; }
    }
    setPartners((prev) => prev.map((p) => (p.id === partnerId ? { ...p, name } : p)));
  };

  const handleDeletePartner = async (partnerId: string) => {
    if (supabase && !isDemoMode) {
      await supabase.from('partners').delete().eq('id', partnerId);
    }
    setPartners((prev) => prev.filter((p) => p.id !== partnerId));
  };

  const handleUpdateProfile = async (input: { nickname: string; region_code: string }) => {
    const matched = ILSANDONG_REGIONS.find((r) => r.code === input.region_code);
    if (supabase && !isDemoMode) {
      await supabase
        .from('profiles')
        .update({ nickname: input.nickname, region_code: input.region_code })
        .eq('id', profile.id);
    }
    setProfile((prev) => ({
      ...prev,
      nickname: input.nickname,
      region_code: input.region_code,
      region_name: matched ? matched.name : prev.region_name,
    }));
  };

  const handleSignOut = async () => {
    if (supabase && !isDemoMode) {
      await supabase.auth.signOut();
    }
    setSettingsModalOpen(false);
    setSignedIn(false);
  };

  const handleDeleteAccount = async () => {
    if (supabase && !isDemoMode) {
      await supabase.rpc('delete_my_account');
    }
    setSettingsModalOpen(false);
    setSignedIn(false);
  };

  const handleCheerNeighbor = async (targetUserId: string): Promise<boolean> => {
    if (!requireLogin('이웃 강아지에게 응원 발바닥을 보내려면 1초 로그인이 필요해요 🐾')) return false;
    const already = leaderboard.some((e) => e.user_id === targetUserId && e.cheered_by_me);
    if (already) return false;

    // 낙관적 UI 즉시 반영 (일 1회 중복 방어)
    setLeaderboard((prev) =>
      prev.map((e) =>
        e.user_id === targetUserId
          ? { ...e, cheer_count: (e.cheer_count ?? 0) + 1, cheered_by_me: true }
          : e
      )
    );

    if (supabase && !isDemoMode) {
      const { data } = await supabase.rpc('cheer_neighbor', { p_to_user_id: targetUserId });
      const row = Array.isArray(data) ? data[0] : data;
      if (row && typeof row.cheer_count !== 'undefined') {
        setLeaderboard((prev) =>
          prev.map((e) =>
            e.user_id === targetUserId
              ? { ...e, cheer_count: Number(row.cheer_count), cheered_by_me: true }
              : e
          )
        );
      }
    }
    return true;
  };

  const handleReportAbuse = async (targetUserId: string, reason: string) => {
    if (!requireLogin('부정행위 신고는 로그인 후 이용할 수 있어요')) return;
    const target = leaderboard.find((e) => e.user_id === targetUserId);
    if (supabase && !isDemoMode) {
      await supabase.from('abuse_reports').insert({
        reporter_id: profile.id,
        target_user_id: targetUserId,
        reason,
      });
    }
    setReports((prev) => [
      {
        id: `rep-${Date.now()}`,
        reporter_id: profile.id,
        target_user_id: targetUserId,
        target_nickname: target?.nickname || '사용자',
        reason,
        status: 'pending',
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleSubmitRegionRequest = async (districtName: string, regionName: string) => {
    if (!requireLogin('우리 동네 오픈 투표는 1초 로그인 후 참여할 수 있어요 🗺️')) return;
    if (supabase && !isDemoMode) {
      await supabase.rpc('request_region_open', {
        p_district_name: districtName,
        p_region_name: regionName,
      });
    }
    setRegionRequests((prev) => {
      const idx = prev.findIndex(
        (r) => r.district_name === districtName && r.region_name === regionName
      );
      if (idx >= 0) {
        return prev.map((r, i) =>
          i === idx ? { ...r, request_count: r.request_count + 1, updated_at: new Date().toISOString() } : r
        );
      }
      return [
        {
          id: `req-${Date.now()}`,
          district_name: districtName,
          region_name: regionName,
          request_count: 1,
          status: 'pending',
          updated_at: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const handleToggleSponsor = async (sponsorId: string, nextActive: boolean) => {
    if (supabase && !isDemoMode) {
      await supabase.rpc('admin_toggle_sponsor', {
        p_sponsor_id: sponsorId,
        p_is_active: nextActive,
      });
    }
    setSponsors((prev) => prev.map((s) => (s.id === sponsorId ? { ...s, is_active: nextActive } : s)));
  };

  const handleResolveReport = async (reportId: string, status: 'resolved' | 'dismissed') => {
    if (supabase && !isDemoMode) {
      await supabase.rpc('admin_resolve_report', {
        p_report_id: reportId,
        p_status: status,
        p_delete_walk: status === 'resolved',
      });
    }
    setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
  };

  const handleOpenRegion = async (requestId: string) => {
    if (supabase && !isDemoMode) {
      await supabase.rpc('admin_open_requested_region', {
        p_request_id: requestId,
        p_new_region_code: `41287${String(Date.now()).slice(-5)}`,
      });
    }
    setRegionRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'opened' } : r))
    );
  };

  const handleLinkKakao = async () => {
    if (!supabase || isDemoMode) return;
    const { error } = await supabase.auth.linkIdentity({
      provider: 'kakao',
      options: { redirectTo: getAuthCallbackUrl() },
    });
    if (error) {
      setEntryToast(`카카오 백업 연결 실패: ${error.message}`);
    }
  };

  const isAuthCallbackRoute = typeof window !== 'undefined' && window.location.pathname === '/auth/callback';

  if (authLoading && !isAuthCallbackRoute) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <div className="text-4xl animate-bounce">🐾</div>
        <p className="text-xs font-bold text-slate-400">산책왕 계정을 불러오는 중...</p>
      </div>
    );
  }



  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-950 overflow-x-hidden text-white">
          <InAppBrowserBanner />

          {isDemoMode && (
            <div className="bg-indigo-600/90 text-white text-[11px] font-bold text-center py-1.5 px-3">
              🧪 v1.2.4 로컬 체험 모드 (게스트 트랙 · 다견 복수체크 · 도장판 · 레벨 발자국 즉시 검수)
            </div>
          )}

          {isGuest && (
            <div className="bg-[#FEE500] text-[#191919] text-xs font-black py-2 px-4 flex items-center justify-between gap-2">
              <span className="truncate">👀 전국 트랙 구경 중 · 로그인 없이 바로 시작하고 월간 챌린지 도전 🐾</span>
              <button
                type="button"
                onClick={() => setGuestLoginPrompt('카카오 1초 로그인하고 우리 강아지도 트랙에 올려보세요 🐾')}
                className="shrink-0 px-3 py-1 rounded-lg bg-[#191919] text-[#FEE500] text-[11px] font-black"
              >
                1초 시작
              </button>
            </div>
          )}

          {!isDemoMode && signedIn && partners.length === 0 && (
            <div className="bg-amber-400 text-slate-950 text-xs font-black py-2 px-4 flex items-center justify-between gap-2">
              <span>🐾 첫 산책 파트너(강아지·솜뭉치)를 등록해 주세요!</span>
              <button
                type="button"
                onClick={() => setPartnerModalOpen(true)}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-950 text-amber-300 text-[11px] font-black"
              >
                지금 등록
              </button>
            </div>
          )}

          <InstallPwaBanner />

          {entryToast && (
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm">
              <button
                type="button"
                onClick={() => setEntryToast(null)}
                className="w-full text-left px-4 py-3 rounded-2xl bg-amber-950/95 border border-amber-400/50 text-amber-100 text-xs font-semibold shadow-xl backdrop-blur flex items-center justify-between gap-2"
              >
                <span className="min-w-0 leading-snug">{entryToast}</span>
                <span className="shrink-0 text-amber-300 text-[11px]">닫기</span>
              </button>
            </div>
          )}

          <Routes>
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route
              path="/"
              element={
                isGuest ? (
                  <Navigate to="/leaderboard" replace />
                ) : (
                <WalkPage
                  partners={partners.length > 0 ? partners : [FALLBACK_PARTNER]}
                  selectedPartner={selectedPartner}
                  onSelectPartner={(p) => setSelectedPartnerId(p.id)}
                  leaderboard={leaderboard.filter((e) => e.league === selectedPartner.league)}
                  myUserId={profile.id}
                  myWeeklyDistanceM={myWeeklyDistanceM}
                  onCompleteWalk={(draft) => setPendingDraft(draft)}
                />
                )
              }
            />
            <Route
              path="/login"
              element={
                <LoginPage
                  onEnterDemo={() => {
                    setProfile(INITIAL_DEMO_DATA.profile);
                    setPartners(INITIAL_DEMO_DATA.partners);
                    setSelectedPartnerId(INITIAL_DEMO_DATA.partners[0].id);
                    setWalks(INITIAL_DEMO_DATA.walks);
                    setLeaderboard(INITIAL_DEMO_DATA.leaderboard);
                    setSponsors(INITIAL_DEMO_DATA.sponsors);
                    setReports(INITIAL_DEMO_DATA.reports);
                    setRegionRequests(INITIAL_DEMO_DATA.regionRequests);
                    setSignedIn(true);
                  }}
                />
              }
            />
            <Route
              path="/result"
              element={
                <ResultPage
                  draft={pendingDraft}
                  profile={profile}
                  myRank={myCurrentRank}
                  onSaveWalk={handleSaveWalk}
                  onDiscardWalk={() => setPendingDraft(null)}
                />
              }
            />
            <Route
              path="/leaderboard"
              element={
                <LeaderboardPage
                  selectedRegionCode={selectedRegionCode}
                  onChangeRegionCode={setSelectedRegionCode}
                  selectedLeague={selectedLeague}
                  onChangeLeague={setSelectedLeague}
                  entries={leaderboard}
                  myUserId={profile.id}
                  hallOfFame={isDemoMode ? INITIAL_DEMO_DATA.hallOfFame : null}
                  sponsors={sponsors}
                  regionRequests={regionRequests}
                  onReportAbuse={handleReportAbuse}
                  onCheerNeighbor={handleCheerNeighbor}
                  onSubmitRegionRequest={handleSubmitRegionRequest}
                  equippedCosmetics={cosmetics}
                  myLifetimeDistanceM={myLifetimeDistanceM}
                  myMonthlyDistanceM={myMonthlyDistanceM}
                  onQuickSimulateWalk={isDemoMode ? handleQuickSimulateWalk : undefined}
                  myWalks={walks}
                  onUpdateCosmetics={handleUpdateCosmetics}
                  myAvatarUrl={profile.avatar_url}
                />
              }
            />
            <Route
              path="/activity"
              element={
                <ActivityPage
                  profile={profile}
                  partners={partners}
                  walks={walks}
                  onDeleteWalk={handleDeleteWalk}
                  onOpenPartnerModal={() => setPartnerModalOpen(true)}
                  onOpenSettings={() => setSettingsModalOpen(true)}
                />
              }
            />
            <Route
              path="/shop"
              element={
                <ShopPage
                  primaryPartner={selectedPartner}
                  walks={walks}
                  myRank={myCurrentRank}
                  cosmetics={cosmetics}
                  onUpdateCosmetics={handleUpdateCosmetics}
                />
              }
            />
            <Route
              path="/admin"
              element={
                <AdminPage
                  isAdmin={profile.is_admin}
                  sponsors={sponsors}
                  reports={reports}
                  regionRequests={regionRequests}
                  onToggleSponsor={handleToggleSponsor}
                  onResolveReport={handleResolveReport}
                  onOpenRegion={handleOpenRegion}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          {/* 하단 고정 탭 네비게이션 (일반 유저 4탭 / 관리자 5탭) */}
          <nav aria-label="하단 주 메뉴" className="fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur border-t border-slate-800">
            <div
              className={`max-w-md mx-auto grid py-2 ${
                profile.is_admin ? 'grid-cols-5' : 'grid-cols-4'
              }`}
            >
              <NavLink
                to="/leaderboard"
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-1 text-[11px] font-bold ${
                    isActive ? 'text-amber-400' : 'text-slate-500'
                  }`
                }
              >
                <Trophy className="w-5 h-5" />
                랭킹
              </NavLink>
              <NavLink
                to="/"
                end
                onClick={(e) => {
                  if (isGuest) {
                    e.preventDefault();
                    setGuestLoginPrompt('산책을 측정하고 동네 랭킹에 올리려면 1초 로그인이 필요해요 🐾');
                  }
                }}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-1 text-[11px] font-bold ${
                    isActive ? 'text-amber-400' : 'text-slate-500'
                  }`
                }
              >
                <Footprints className="w-5 h-5" />
                산책
              </NavLink>
              <NavLink
                to="/activity"
                onClick={(e) => {
                  if (isGuest) {
                    e.preventDefault();
                    setGuestLoginPrompt('내 산책 기록과 주간 도장판을 보려면 1초 로그인이 필요해요 🗓️');
                  }
                }}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-1 text-[11px] font-bold ${
                    isActive ? 'text-amber-400' : 'text-slate-500'
                  }`
                }
              >
                <User className="w-5 h-5" />
                내 활동
              </NavLink>
              <NavLink
                to="/shop"
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-1 text-[11px] font-bold ${
                    isActive ? 'text-amber-400' : 'text-slate-500'
                  }`
                }
              >
                <Sparkles className="w-5 h-5" />
                꾸미기
              </NavLink>
              {profile.is_admin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-1 py-1 text-[11px] font-bold ${
                      isActive ? 'text-amber-400' : 'text-slate-500'
                    }`
                  }
                >
                  <Shield className="w-5 h-5" />
                  어드민
                </NavLink>
              )}
            </div>
          </nav>

          <GuestLoginModal
            open={guestLoginPrompt !== null}
            reason={guestLoginPrompt ?? undefined}
            onClose={() => setGuestLoginPrompt(null)}
            onEnterDemoFallback={() => {
              setProfile(INITIAL_DEMO_DATA.profile);
              setPartners(INITIAL_DEMO_DATA.partners);
              setSelectedPartnerId(INITIAL_DEMO_DATA.partners[0].id);
              setWalks(INITIAL_DEMO_DATA.walks);
              setLeaderboard(INITIAL_DEMO_DATA.leaderboard);
              setSponsors(INITIAL_DEMO_DATA.sponsors);
              setReports(INITIAL_DEMO_DATA.reports);
              setRegionRequests(INITIAL_DEMO_DATA.regionRequests);
              setSignedIn(true);
            }}
          />

          <PartnerModal
            open={partnerModalOpen}
            partners={partners}
            onClose={() => setPartnerModalOpen(false)}
            onAddPartner={handleAddPartner}
            onDeletePartner={handleDeletePartner}
            onRenamePartner={handleRenamePartner}
            userId={profile.id}
            avatarUrl={profile.avatar_url}
            onAvatarChange={(url) => setProfile((prev) => ({ ...prev, avatar_url: url }))}
          />
          <SettingsModal
            open={settingsModalOpen}
            profile={profile}
            isAnonymous={isAnonymousUser}
            uiTheme={uiTheme}
            onChangeUiTheme={setUiTheme}
            onLinkKakao={handleLinkKakao}
            onClose={() => setSettingsModalOpen(false)}
            onUpdateProfile={handleUpdateProfile}
            onSignOut={handleSignOut}
            onDeleteAccount={handleDeleteAccount}
          />
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
