import type { LeaderboardEntry } from '../types/database';

/**
 * 트랙 맵 선별 노출 (v1.2 핵심 UI 밀도 방어)
 * - 1~3위(TOP 3) + 내 앞 1명 + 나 + 내 뒤 1명만 중복 제거 후 최대 6명 노출
 */
export function selectTrackVisibleEntries(
  sortedEntries: LeaderboardEntry[],
  myUserId: string
): { visibleEntries: LeaderboardEntry[]; visibleUserIds: Set<string> } {
  const indexSet = new Set<number>();

  // TOP 3 (0, 1, 2)
  for (let i = 0; i < Math.min(3, sortedEntries.length); i++) {
    indexSet.add(i);
  }

  // 나 + 내 앞 1명 + 내 뒤 1명
  const myIdx = sortedEntries.findIndex((e) => e.user_id === myUserId);
  if (myIdx >= 0) {
    if (myIdx - 1 >= 0) indexSet.add(myIdx - 1);
    indexSet.add(myIdx);
    if (myIdx + 1 < sortedEntries.length) indexSet.add(myIdx + 1);
  }

  const visibleEntries = Array.from(indexSet)
    .sort((a, b) => a - b)
    .map((idx) => sortedEntries[idx]);

  const visibleUserIds = new Set(visibleEntries.map((e) => e.user_id));
  return { visibleEntries, visibleUserIds };
}
