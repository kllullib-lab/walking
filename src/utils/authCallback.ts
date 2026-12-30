export interface ParsedOAuthCallback {
  code: string | null;
  error: string | null;
  errorCode: string | null;
  errorDescription: string | null;
  errorMessage: string | null;
  hint: string | null;
}

export function buildAuthCallbackUrl(origin: string): string {
  const normalized = (origin || '').trim().replace(/\/+$/, '');
  return `${normalized}/auth/callback`;
}

function resolveKoreanHint(raw: string): string | null {
  const lower = raw.toLowerCase();
  if (lower.includes('email')) {
    return '카카오 계정의 이메일 제공 동의 또는 대표 이메일 인증 상태를 확인해 주세요.';
  }
  if (lower.includes('access_denied') || lower.includes('cancel')) {
    return '카카오 로그인 동의가 취소되었습니다. 다시 시도해 주세요.';
  }
  if (lower.includes('redirect') || lower.includes('invalid_client')) {
    return 'Supabase Redirect URLs(/auth/callback) 또는 카카오 앱 설정을 확인해 주세요.';
  }
  if (lower.includes('database error') || lower.includes('server_error')) {
    return '계정 생성 중 서버 오류가 발생했습니다. Supabase Auth 로그를 확인해 주세요.';
  }
  return null;
}

export function parseOAuthCallbackParams(search: string, hash: string): ParsedOAuthCallback {
  const cleanSearch = (search || '').startsWith('?') ? (search || '').slice(1) : (search || '');
  const cleanHash = (hash || '').startsWith('#') ? (hash || '').slice(1) : (hash || '');

  const searchParams = new URLSearchParams(cleanSearch);
  const hashParams = new URLSearchParams(cleanHash);

  const code = searchParams.get('code') || hashParams.get('code') || null;
  const error = searchParams.get('error') || hashParams.get('error') || null;
  const errorCode = searchParams.get('error_code') || hashParams.get('error_code') || null;
  const errorDescription =
    searchParams.get('error_description') || hashParams.get('error_description') || null;

  if (!error && !errorCode && !errorDescription) {
    return {
      code,
      error: null,
      errorCode: null,
      errorDescription: null,
      errorMessage: null,
      hint: null,
    };
  }

  const parts = [errorCode || error, errorDescription].filter(Boolean) as string[];
  const errorMessage = parts.join(' — ');
  const hint = resolveKoreanHint(errorMessage);

  return {
    code,
    error,
    errorCode,
    errorDescription,
    errorMessage,
    hint,
  };
}
