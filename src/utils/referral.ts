// v1.3.4 신년 딥링크(?event=ny2027&ref=...) 안전 정제, 세션 보관 및 최초 1회 어트리뷰션 헬퍼

export type AllowedEntryEvent = 'ny2027';

export interface ParsedEntryParams {
  event: AllowedEntryEvent | null;
  ref: string | null;
}

const REF_PATTERN = /^[a-zA-Z0-9_-]{1,32}$/;
const SESSION_REF_KEY = 'walkking_entry_ref_v1';
const SESSION_EVENT_KEY = 'walkking_entry_event_v1';
const SESSION_NY_TOAST_KEY = 'walkking_ny2027_toast_shown_v1';

export const NEW_YEAR_WELCOME_MESSAGE =
  '🌅 2027 새해 첫 산책 챌린지 입장! 1/1~1/7 1회 산책으로 0원 황금 프레임 해금';

/**
 * URL 쿼리에서 event(화이트리스트)와 ref(영문·숫자·_·- 최대 32자)를 XSS 안전하게 파싱합니다.
 */
export function parseEntryParams(search: string | null | undefined): ParsedEntryParams {
  if (!search || typeof search !== 'string') {
    return { event: null, ref: null };
  }

  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  } catch {
    return { event: null, ref: null };
  }

  const rawEvent = (params.get('event') ?? '').trim().toLowerCase();
  const event: AllowedEntryEvent | null = rawEvent === 'ny2027' ? 'ny2027' : null;

  const rawRef = (params.get('ref') ?? '').trim();
  const ref = REF_PATTERN.test(rawRef) ? rawRef : null;

  return { event, ref };
}

/**
 * 최초 1회 유입 채널(1st-touch) 결정 헬퍼:
 * - 기존에 저장된 referral_source가 있으면 절대 덮어쓰지 않고 유지합니다.
 * - 기존 값이 없을 때만 정규식 검증을 통과한 candidateRef를 반환합니다.
 */
export function resolveInitialReferralSource(
  existingReferral: string | null | undefined,
  candidateRef: string | null | undefined
): string | null {
  const normalizedExisting = typeof existingReferral === 'string' ? existingReferral.trim() : '';
  if (normalizedExisting && REF_PATTERN.test(normalizedExisting)) {
    return normalizedExisting;
  }
  const normalizedCandidate = typeof candidateRef === 'string' ? candidateRef.trim() : '';
  return REF_PATTERN.test(normalizedCandidate) ? normalizedCandidate : null;
}

/**
 * 세션 스토리지에 안전하게 유입 파라미터를 보관합니다 (Safari 프라이빗 모드 방어).
 */
export function captureEntrySession(search: string | null | undefined): ParsedEntryParams {
  const parsed = parseEntryParams(search);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (parsed.ref) {
        window.sessionStorage.setItem(SESSION_REF_KEY, parsed.ref);
      }
      if (parsed.event) {
        window.sessionStorage.setItem(SESSION_EVENT_KEY, parsed.event);
      }
    }
  } catch {
    // 프라이빗 모드 등 storage 제한 환경에서는 조용히 무시
  }
  return parsed;
}

export function getStoredEntryRef(): string | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const val = window.sessionStorage.getItem(SESSION_REF_KEY);
    return val && REF_PATTERN.test(val) ? val : null;
  } catch {
    return null;
  }
}

export function shouldShowNewYearWelcome(event: AllowedEntryEvent | null): boolean {
  if (event !== 'ny2027') return false;
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return true;
    return window.sessionStorage.getItem(SESSION_NY_TOAST_KEY) !== '1';
  } catch {
    return true;
  }
}

export function markNewYearWelcomeShown(): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(SESSION_NY_TOAST_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}
