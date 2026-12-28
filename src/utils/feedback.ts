/**
 * 1분 무료 Google Forms 베타 피드백 설문 링크 유틸 (확정안 4-A · v1.3.2)
 * - https:// 프로토콜만 허용 (javascript:, data:, http: 등 차단)
 * - 개인정보·닉네임·위치정보를 URL 쿼리에 절대 첨부하지 않음
 * - 환경변수 미설정·오타 시 null 반환 (안전 폴백)
 */

const MAX_FEEDBACK_URL_LENGTH = 500;

export function sanitizeFeedbackFormUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_FEEDBACK_URL_LENGTH) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getFeedbackFormUrl(): string | null {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return sanitizeFeedbackFormUrl(env?.VITE_FEEDBACK_FORM_URL);
}
