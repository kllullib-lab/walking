/**
 * 한국어 받침 여부에 따라 '와/과', '이/가', '을/를' 조사를 자동 선택합니다.
 */
function hasFinalConsonant(word: string): boolean {
  const trimmed = word.trim();
  if (!trimmed) return false;
  const lastCharCode = trimmed.charCodeAt(trimmed.length - 1);
  if (lastCharCode >= 0xac00 && lastCharCode <= 0xd7a3) {
    return (lastCharCode - 0xac00) % 28 !== 0;
  }
  return false;
}

export function withWaGwa(word: string): string {
  return `${word}${hasFinalConsonant(word) ? '과' : '와'}`;
}

export function withIGa(word: string): string {
  return `${word}${hasFinalConsonant(word) ? '이' : '가'}`;
}

export function formatDistanceKm(distanceM: number): string {
  return (Math.max(0, distanceM) / 1000).toFixed(2);
}

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
