import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = process.cwd();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'walkking-test-'));

async function loadTsModule(relPath) {
  const outfile = path.join(tmpDir, path.basename(relPath, '.ts') + '.mjs');
  await build({
    entryPoints: [path.join(root, relPath)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    logLevel: 'silent',
  });
  return import(pathToFileURL(outfile).href);
}

const levelMod = await loadTsModule('src/utils/levelSystem.ts');
const cosmeticsMod = await loadTsModule('src/utils/cosmetics.ts');
const stampMod = await loadTsModule('src/utils/stampSystem.ts');
const particleMod = await loadTsModule('src/utils/koreanParticle.ts');
const trackMod = await loadTsModule('src/utils/trackSelection.ts');
const inAppMod = await loadTsModule('src/utils/inAppBrowser.ts');

test('levelSystem: 6단계 계급 경계값 (0, 10, 30, 80, 200, 500km)', () => {
  assert.equal(levelMod.WALKKING_LEVELS.length, 6);
  assert.equal(levelMod.getLevelByDistanceM(0).current.lv, 1);
  assert.equal(levelMod.getLevelByDistanceM(0).current.name, '집 앞 마실견');
  assert.equal(levelMod.getLevelByDistanceM(9999).current.lv, 1);
  assert.equal(levelMod.getLevelByDistanceM(10000).current.lv, 2);
  assert.equal(levelMod.getLevelByDistanceM(30000).current.lv, 3);
  assert.equal(levelMod.getLevelByDistanceM(80000).current.lv, 4);
  assert.equal(levelMod.getLevelByDistanceM(200000).current.lv, 5);
  const top = levelMod.getLevelByDistanceM(500000);
  assert.equal(top.current.lv, 6);
  assert.equal(top.current.name, '전설의 산책왕');
  assert.equal(top.progressPercent, 100);
  assert.equal(top.next, null);
});

test('cosmetics: 1~3위 자동 프레임 및 커스텀 프레임 우선순위', () => {
  assert.ok(cosmeticsMod.getEffectiveFrameClass(1, 'auto').includes('amber-400'));
  assert.ok(cosmeticsMod.getEffectiveFrameClass(2, 'auto').includes('slate-300'));
  assert.ok(cosmeticsMod.getEffectiveFrameClass(3, 'auto').includes('orange-400'));
  assert.ok(cosmeticsMod.getEffectiveFrameClass(6, 'auto').includes('slate-600'));
  // 커스텀 장착 시 1위라도 커스텀 우선
  assert.ok(cosmeticsMod.getEffectiveFrameClass(1, 'clover_mint').includes('emerald-400'));
  assert.equal(cosmeticsMod.getTrailFx('blossom'), '🌸');
  assert.equal(cosmeticsMod.getHatBadge('santa'), '🎅');
});

test('stampSystem: KST 월~일 7칸 도장 및 주 5회 무료 보상 해금 판정', () => {
  // 2026-12-20(일) KST 기준 이번 주는 12-14(월) ~ 12-20(일)
  const refNow = new Date('2026-12-20T12:00:00+09:00');
  const makeWalk = (iso, dist) => ({
    id: iso,
    user_id: 'u1',
    partner_id: 'p1',
    league: 'dog',
    region_code: '4128559000',
    distance_m: dist,
    duration_sec: 1200,
    avg_speed_kmh: 4.5,
    started_at: iso,
    ended_at: iso,
    created_at: iso,
  });

  const fourDays = [
    makeWalk('2026-12-14T09:00:00+09:00', 2000),
    makeWalk('2026-12-15T19:00:00+09:00', 2500),
    makeWalk('2026-12-16T18:00:00+09:00', 1800),
    makeWalk('2026-12-18T20:00:00+09:00', 3000),
  ];
  const board4 = stampMod.buildWeeklyStampBoard(fourDays, refNow);
  assert.equal(board4.days.length, 7);
  assert.equal(board4.completedDays, 4);
  assert.equal(board4.cloverRewardUnlocked, false);
  assert.equal(board4.remainingForReward, 1);

  const fiveDays = [...fourDays, makeWalk('2026-12-20T08:30:00+09:00', 2200)];
  const board5 = stampMod.buildWeeklyStampBoard(fiveDays, refNow);
  assert.equal(board5.completedDays, 5);
  assert.equal(board5.cloverRewardUnlocked, true);
  assert.equal(board5.remainingForReward, 0);

  assert.equal(stampMod.formatStampDateBadge('2026-12-20T09:00:00+09:00'), '🐾 산책 완료! 12.20');
});

test('trackSelection: TOP 3 + 내 앞 1명 + 나 + 내 뒤 1명 중복 제거 (1·3·4·6·10위)', () => {
  const racers = Array.from({ length: 10 }, (_, i) => ({
    rank: i + 1,
    user_id: `u${i + 1}`,
    nickname: `유저${i + 1}`,
    partner_name: `멍${i + 1}`,
    partner_emoji: '🐶',
    breed: '푸들',
    region_code: '4128559000',
    region_name: '장항2동',
    league: 'dog',
    total_distance_m: (10 - i) * 1500,
    walk_count: 3,
    consecutive_wins: 0,
  }));

  // 내가 1위: TOP 3만 (3명)
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u1').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3']
  );
  // 내가 3위: 1,2,3 + 내 뒤 4위 (4명)
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u3').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3', 'u4']
  );
  // 내가 4위: 1,2,3 + 나 4위 + 내 뒤 5위 (5명)
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u4').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3', 'u4', 'u5']
  );
  // 내가 6위: 1,2,3 + 내 앞 5위 + 나 6위 + 내 뒤 7위 (6명)
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u6').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3', 'u5', 'u6', 'u7']
  );
  // 내가 10위(꼴찌): 1,2,3 + 내 앞 9위 + 나 10위 (5명)
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u10').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3', 'u9', 'u10']
  );
});

test('koreanParticle: 한글 받침 유무별 와/과 조사 및 거리·시간 포맷', () => {
  assert.equal(particleMod.withWaGwa('두부'), '두부와');
  assert.equal(particleMod.withWaGwa('보리'), '보리와');
  assert.equal(particleMod.withWaGwa('구름'), '구름과');
  assert.equal(particleMod.withWaGwa('두부 & 구름'), '두부 & 구름과');
  assert.equal(particleMod.formatDistanceKm(3450), '3.45');
  assert.equal(particleMod.formatDuration(3665), '1:01:05');
});


test('levelTrail: Lv.1~Lv.6 누적 거리별 자동 발자국 진화 및 시즌 커스텀 우선순위', () => {
  const cases = [
    { dist: 0, lv: 1, icon: '🌱' },
    { dist: 10000, lv: 2, icon: '🐾' },
    { dist: 30000, lv: 3, icon: '🍃' },
    { dist: 80000, lv: 4, icon: '💠' },
    { dist: 200000, lv: 5, icon: '✨' },
    { dist: 500000, lv: 6, icon: '🌟' },
  ];
  for (const c of cases) {
    const res = cosmeticsMod.getEffectiveTrailFx('none', c.dist);
    assert.equal(res.isLevelAuto, true);
    assert.equal(res.level.lv, c.lv);
    assert.equal(res.fx, c.icon);
  }
  // 시즌 커스텀 발자국 선택 시 레벨 자동 발자국보다 우선 적용
  const custom = cosmeticsMod.getEffectiveTrailFx('blossom', 500000);
  assert.equal(custom.isLevelAuto, false);
  assert.equal(custom.fx, '🌸');
});

test('inAppBrowser: 카톡·인스타·당근·네이버 인앱 감지 및 Android Chrome intent URL 생성', () => {
  const kakao = inAppMod.detectInAppBrowser(
    'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 KAKAOTALK 10.8.0'
  );
  assert.equal(kakao.isInApp, true);
  assert.equal(kakao.appName, '카카오톡');
  assert.equal(kakao.platform, 'android');

  const insta = inAppMod.detectInAppBrowser(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Instagram 340.0.0'
  );
  assert.equal(insta.isInApp, true);
  assert.equal(insta.appName, '인스타그램');
  assert.equal(insta.platform, 'ios');

  const daangn = inAppMod.detectInAppBrowser(
    'Mozilla/5.0 (Linux; Android 13) Daangn/24.10.0'
  );
  assert.equal(daangn.isInApp, true);
  assert.equal(daangn.appName, '당근');

  const normalSafari = inAppMod.detectInAppBrowser(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1'
  );
  assert.equal(normalSafari.isInApp, false);
  assert.equal(normalSafari.platform, 'ios');

  const intent = inAppMod.buildAndroidChromeIntentUrl('https://walkking.vercel.app/leaderboard?ref=daangn');
  assert.equal(
    intent,
    'intent://walkking.vercel.app/leaderboard?ref=daangn#Intent;scheme=https;package=com.android.chrome;end'
  );
});

test.after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('8. monthlyTheme 12개월 테마 및 3단계(5/15/25km) 진행률 검증', async () => {
  const mod = await loadTsModule('src/utils/monthlyTheme.ts');
  assert.equal(mod.MONTHLY_THEMES.length, 12);

  // 1월 호수공원, 2월 롯데월드타워 확인 (KST 기준)
  const jan = mod.getCurrentMonthlyTheme(new Date('2027-01-10T03:00:00Z'));
  assert.equal(jan.month, 1);
  assert.ok(jan.title.includes('호수공원'));
  const feb = mod.getCurrentMonthlyTheme(new Date('2027-02-10T03:00:00Z'));
  assert.equal(feb.month, 2);
  assert.ok(feb.title.includes('롯데월드타워'));

  // 3단계 진행률 검증: 0m -> tier 0, 6000m -> tier 1, 16000m -> tier 2, 26000m -> tier 3 완주
  assert.equal(mod.computeMonthlyThemeProgress(0, new Date('2027-01-10T03:00:00Z')).achievedTier, 0);
  const p1 = mod.computeMonthlyThemeProgress(6000, new Date('2027-01-10T03:00:00Z'));
  assert.equal(p1.achievedTier, 1);
  assert.equal(p1.remainingToNextM, 9000);
  const p2 = mod.computeMonthlyThemeProgress(16000, new Date('2027-01-10T03:00:00Z'));
  assert.equal(p2.achievedTier, 2);
  const p3 = mod.computeMonthlyThemeProgress(26000, new Date('2027-01-10T03:00:00Z'));
  assert.equal(p3.achievedTier, 3);
  assert.equal(p3.isCompleted, true);
  assert.equal(p3.progressPercent, 100);

  // 월간 합산은 해당 KST 월 기록만 합산 (이전 달 제외)
  const monthlyM = mod.computeMonthlyWalkDistanceM(
    [
      { distance_m: 3200, ended_at: '2026-12-20T05:00:00Z' },
      { distance_m: 4800, ended_at: '2026-12-21T05:00:00Z' },
      { distance_m: 9999, ended_at: '2026-11-25T05:00:00Z' },
    ],
    new Date('2026-12-21T12:00:00Z')
  );
  assert.equal(monthlyM, 8000);
});
