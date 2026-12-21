import { useCallback, useEffect, useRef, useState } from 'react';
import { isDemoMode } from '../lib/supabase';

export type WalkStatus = 'idle' | 'countdown' | 'walking' | 'paused' | 'auto_paused';

export interface WalkTrackerState {
  status: WalkStatus;
  countdown: number;
  distanceM: number;
  durationSec: number;
  currentSpeedKmh: number;
  gpsAccuracyM: number | null;
  gpsError: string | null;
  backgroundWarningSec: number | null;
  startedAt: string | null;
}

const STORAGE_KEY = 'walkking_active_walk_v112';
const MAX_HUMAN_SPEED_KMH = 15.0;
const MIN_STEP_M = 3.0;
const MAX_ACCURACY_M = 35.0;
const AUTO_PAUSE_IDLE_SEC = 20;

function haversineDistanceM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function speakMilestone(km: number) {
  try {
    if ('vibrate' in navigator) {
      navigator.vibrate([120, 80, 120]);
    }
    if ('speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(`${km}킬로미터 달성! 오늘도 산책왕을 향해 가고 있어요.`);
      utter.lang = 'ko-KR';
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    }
  } catch {
    // 일부 iOS 인앱 브라우저 TTS 제한 무시
  }
}

export function useWalkTracker(voiceEnabled: boolean) {
  const [state, setState] = useState<WalkTrackerState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<WalkTrackerState>;
        if (parsed.distanceM && parsed.startedAt) {
          return {
            status: 'paused',
            countdown: 0,
            distanceM: parsed.distanceM,
            durationSec: parsed.durationSec || 0,
            currentSpeedKmh: 0,
            gpsAccuracyM: null,
            gpsError: null,
            backgroundWarningSec: null,
            startedAt: parsed.startedAt,
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return {
      status: 'idle',
      countdown: 0,
      distanceM: 0,
      durationSec: 0,
      currentSpeedKmh: 0,
      gpsAccuracyM: null,
      gpsError: null,
      backgroundWarningSec: null,
      startedAt: null,
    };
  });

  /**
   * Zero Location Leak:
   * 직전 GPS 좌표 1개만 휘발성 Ref 메모리에 보관해 거리(m)만 산출 후 즉시 덮어씁니다.
   * 좌표 배열·localStorage·서버 어디에도 위치 좌표를 저장하지 않습니다.
   */
  const lastCoordRef = useRef<{ lat: number; lon: number; ts: number } | null>(null);
  const lastMoveTsRef = useRef<number>(Date.now());
  const watchIdRef = useRef<number | null>(null);
  const lastMilestoneKmRef = useRef<number>(0);
  const hiddenAtRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const requestWakeLock = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // 미지원 기기/배터리 절전 모드 무시
    }
  }, []);

  const releaseWakeLock = useCallback(async () => {
    try {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    } catch {
      // ignore
    }
  }, []);

  // 진행 중 산책 거리·시간만 localStorage 자동 백업 (좌표 없음)
  useEffect(() => {
    if (state.status === 'walking' || state.status === 'paused' || state.status === 'auto_paused') {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            distanceM: state.distanceM,
            durationSec: state.durationSec,
            startedAt: state.startedAt,
          })
        );
      } catch {
        // ignore quota error
      }
    }
  }, [state.status, state.distanceM, state.durationSec, state.startedAt]);

  // 1km 마일스톤 진동 + 음성 피드백
  useEffect(() => {
    const currentKm = Math.floor(state.distanceM / 1000);
    if (currentKm > lastMilestoneKmRef.current && currentKm >= 1) {
      lastMilestoneKmRef.current = currentKm;
      if (voiceEnabled) {
        speakMilestone(currentKm);
      } else if ('vibrate' in navigator) {
        navigator.vibrate([120, 80, 120]);
      }
    }
  }, [state.distanceM, voiceEnabled]);

  // 3·2·1 카운트다운 타이머
  useEffect(() => {
    if (state.status !== 'countdown') return;
    if (state.countdown <= 1) {
      const t = window.setTimeout(() => {
        lastMoveTsRef.current = Date.now();
        void requestWakeLock();
        setState((prev) => ({
          ...prev,
          status: 'walking',
          countdown: 0,
          startedAt: prev.startedAt || new Date().toISOString(),
        }));
      }, 900);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setState((prev) => ({ ...prev, countdown: prev.countdown - 1 }));
    }, 900);
    return () => window.clearTimeout(t);
  }, [state.status, state.countdown, requestWakeLock]);

  // 산책 시간 1초 타이머 + Auto-Pause 감지
  useEffect(() => {
    if (state.status !== 'walking') return;
    const interval = window.setInterval(() => {
      const idleSec = (Date.now() - lastMoveTsRef.current) / 1000;
      setState((prev) => {
        if (!isDemoMode && idleSec >= AUTO_PAUSE_IDLE_SEC && prev.durationSec > 20) {
          return { ...prev, status: 'auto_paused', currentSpeedKmh: 0 };
        }
        return { ...prev, durationSec: prev.durationSec + 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [state.status]);

  // iOS Safari 백그라운드 전환/화면 꺼짐 감지 (문제 #2 방어)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        if (state.status === 'walking') {
          hiddenAtRef.current = Date.now();
        }
      } else {
        if (state.status === 'walking') {
          void requestWakeLock();
        }
        if (hiddenAtRef.current && state.status === 'walking') {
          const awaySec = Math.round((Date.now() - hiddenAtRef.current) / 1000);
          hiddenAtRef.current = null;
          if (awaySec >= 10) {
            // 22시 QA 개선: 백그라운드 10초 이상 이탈 복귀 시 직선 거리 튐 원천 차단
            lastCoordRef.current = null;
            setState((prev) => ({ ...prev, backgroundWarningSec: awaySec }));
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [state.status, requestWakeLock]);

  // Geolocation watchPosition
  useEffect(() => {
    if (state.status !== 'walking' && state.status !== 'auto_paused') {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      lastCoordRef.current = null;
      return;
    }

    if (isDemoMode || !('geolocation' in navigator)) {
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const now = Date.now();

        setState((prev) => ({ ...prev, gpsAccuracyM: Math.round(accuracy), gpsError: null }));
        if (accuracy > MAX_ACCURACY_M) return;

        if (!lastCoordRef.current) {
          lastCoordRef.current = { lat: latitude, lon: longitude, ts: now };
          return;
        }

        const dtSec = (now - lastCoordRef.current.ts) / 1000;
        if (dtSec < 1) return;

        const stepM = haversineDistanceM(
          lastCoordRef.current.lat,
          lastCoordRef.current.lon,
          latitude,
          longitude
        );
        const speedKmh = (stepM / dtSec) * 3.6;

        // 직전 좌표 즉시 갱신 (배열 저장 없음)
        lastCoordRef.current = { lat: latitude, lon: longitude, ts: now };

        if (stepM >= MIN_STEP_M && speedKmh <= MAX_HUMAN_SPEED_KMH) {
          lastMoveTsRef.current = now;
          setState((prev) => ({
            ...prev,
            status: 'walking',
            distanceM: Math.round(prev.distanceM + stepM),
            currentSpeedKmh: Number(speedKmh.toFixed(1)),
          }));
        }
      },
      (err) => {
        setState((prev) => ({
          ...prev,
          gpsError:
            err.code === 1
              ? '위치 권한이 거부되었어요. 브라우저 설정에서 위치 권한을 허용해 주세요.'
              : 'GPS 신호를 잡는 중이에요. 실외로 이동해 주세요.',
        }));
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [state.status]);

  const startCountdown = useCallback(() => {
    lastMilestoneKmRef.current = 0;
    lastCoordRef.current = null;
    setState({
      status: 'countdown',
      countdown: 3,
      distanceM: 0,
      durationSec: 0,
      currentSpeedKmh: 0,
      gpsAccuracyM: null,
      gpsError: null,
      backgroundWarningSec: null,
      startedAt: new Date().toISOString(),
    });
  }, []);

  const pause = useCallback(() => {
    void releaseWakeLock();
    setState((prev) => ({ ...prev, status: 'paused', currentSpeedKmh: 0 }));
  }, [releaseWakeLock]);

  const resume = useCallback(() => {
    lastMoveTsRef.current = Date.now();
    lastCoordRef.current = null;
    void requestWakeLock();
    setState((prev) => ({ ...prev, status: 'walking', backgroundWarningSec: null }));
  }, [requestWakeLock]);

  const cancelAndReset = useCallback(() => {
    void releaseWakeLock();
    localStorage.removeItem(STORAGE_KEY);
    lastCoordRef.current = null;
    lastMilestoneKmRef.current = 0;
    setState({
      status: 'idle',
      countdown: 0,
      distanceM: 0,
      durationSec: 0,
      currentSpeedKmh: 0,
      gpsAccuracyM: null,
      gpsError: null,
      backgroundWarningSec: null,
      startedAt: null,
    });
  }, [releaseWakeLock]);

  const dismissBackgroundWarning = useCallback(() => {
    setState((prev) => ({ ...prev, backgroundWarningSec: null }));
  }, []);

  // 체험 모드 전용: 실내에서 버튼 1탭으로 +120m 이동 시뮬레이션
  const simulateStep = useCallback((meters = 120) => {
    lastMoveTsRef.current = Date.now();
    setState((prev) => ({
      ...prev,
      status: 'walking',
      distanceM: prev.distanceM + meters,
      durationSec: prev.durationSec + 95,
      currentSpeedKmh: 4.5,
      gpsAccuracyM: 6,
    }));
  }, []);

  const clearSavedBackup = useCallback(() => {
    void releaseWakeLock();
    localStorage.removeItem(STORAGE_KEY);
  }, [releaseWakeLock]);

  return {
    state,
    startCountdown,
    pause,
    resume,
    cancelAndReset,
    dismissBackgroundWarning,
    simulateStep,
    clearSavedBackup,
  };
}
