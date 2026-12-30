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
const monthlyThemeMod = await loadTsModule('src/utils/monthlyTheme.ts');
const trackLayoutMod = await loadTsModule('src/utils/trackLayout.ts');
const newYearMod = await loadTsModule('src/utils/newYearChallenge.ts');
const feedbackMod = await loadTsModule('src/utils/feedback.ts');
const referralMod = await loadTsModule('src/utils/referral.ts');
const resolutionMod = await loadTsModule('src/utils/newYearResolution.ts');
const authCallbackMod = await loadTsModule('src/utils/authCallback.ts');
const uiThemeMod = await loadTsModule('src/utils/uiTheme.ts');

test('1. levelSystem: 6단계 계급 경계값 (0, 10, 30, 80, 200, 500km)', () => {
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

test('2. cosmetics: 1~3위 자동 프레임 및 커스텀 프레임 우선순위', () => {
  assert.ok(cosmeticsMod.getEffectiveFrameClass(1, 'auto').includes('amber-400'));
  assert.ok(cosmeticsMod.getEffectiveFrameClass(2, 'auto').includes('slate-300'));
  assert.ok(cosmeticsMod.getEffectiveFrameClass(3, 'auto').includes('orange-400'));
  assert.ok(cosmeticsMod.getEffectiveFrameClass(6, 'auto').includes('slate-600'));
  // 커스텀 장착 시 1위라도 커스텀 우선
  assert.ok(cosmeticsMod.getEffectiveFrameClass(1, 'clover_mint').includes('emerald-400'));
  assert.equal(cosmeticsMod.getTrailFx('blossom'), '🌸');
  assert.equal(cosmeticsMod.getHatBadge('santa'), '🎅');
});

test('3. stampSystem: KST 월~일 7칸 도장 및 주 5회 무료 보상 해금 판정', () => {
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

test('4. trackSelection: TOP 3 + 내 앞 1명 + 나 + 내 뒤 1명 중복 제거 (1·3·4·6·10위)', () => {
  const racers = Array.from({ length: 10 }, (_, i) => ({
    rank: i + 1,
    user_id: `u${i + 1}`,
    nickname: `유저${i + 1}`,
    partner_name: `멍${i + 1}`,
    partner_emoji: '🐶',
    breed: '푸들',
    region_code: '4128559000',
    region_name: '전국',
    league: 'dog',
    total_distance_m: (10 - i) * 1500,
    walk_count: 3,
    consecutive_wins: 0,
  }));

  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u1').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3']
  );
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u3').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3', 'u4']
  );
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u4').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3', 'u4', 'u5']
  );
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u6').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3', 'u5', 'u6', 'u7']
  );
  assert.deepEqual(
    trackMod.selectTrackVisibleEntries(racers, 'u10').visibleEntries.map((e) => e.user_id),
    ['u1', 'u2', 'u3', 'u9', 'u10']
  );
});

test('5. koreanParticle: 한글 받침 유무별 와/과 조사 및 거리·시간 포맷', () => {
  assert.equal(particleMod.withWaGwa('두부'), '두부와');
  assert.equal(particleMod.withWaGwa('보리'), '보리와');
  assert.equal(particleMod.withWaGwa('구름'), '구름과');
  assert.equal(particleMod.withWaGwa('두부 & 구름'), '두부 & 구름과');
  assert.equal(particleMod.formatDistanceKm(3450), '3.45');
  assert.equal(particleMod.formatDuration(3665), '1:01:05');
});

test('6. levelTrail: Lv.1~Lv.6 누적 거리별 자동 발자국 진화 및 시즌 커스텀 우선순위', () => {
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
  const custom = cosmeticsMod.getEffectiveTrailFx('blossom', 500000);
  assert.equal(custom.isLevelAuto, false);
  assert.equal(custom.fx, '🌸');
});

test('7. inAppBrowser: 카톡·인스타·당근·네이버 인앱 감지 및 Android Chrome intent URL 생성', () => {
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

test('8. monthlyTheme: 12개월 테마 및 3단계(5/15/25km) 경계값·월간 합산 검증', () => {
  assert.equal(monthlyThemeMod.MONTHLY_THEMES.length, 12);

  // 1월·2월·12월 테마 확인 (KST 기준)
  const jan = monthlyThemeMod.getCurrentMonthlyTheme(new Date('2027-01-10T03:00:00Z'));
  assert.equal(jan.month, 1);
  const feb = monthlyThemeMod.getCurrentMonthlyTheme(new Date('2027-02-10T03:00:00Z'));
  assert.equal(feb.month, 2);
  assert.ok(feb.title.includes('롯데월드타워'));
  const dec = monthlyThemeMod.getCurrentMonthlyTheme(new Date('2026-12-25T06:00:00Z'));
  assert.equal(dec.month, 12);
  assert.ok(dec.shortTitle.includes('남산'));

  // 정확 경계값: 4999m -> tier 0, 5000m -> tier 1, 15000m -> tier 2, 25000m -> tier 3 완주
  const ref = new Date('2026-12-25T06:00:00Z');
  assert.equal(monthlyThemeMod.computeMonthlyThemeProgress(4999, ref).achievedTier, 0);
  const p1 = monthlyThemeMod.computeMonthlyThemeProgress(5000, ref);
  assert.equal(p1.achievedTier, 1);
  assert.equal(p1.remainingToNextM, 10000);
  const p2 = monthlyThemeMod.computeMonthlyThemeProgress(15000, ref);
  assert.equal(p2.achievedTier, 2);
  assert.equal(p2.remainingToNextM, 10000);
  const p3 = monthlyThemeMod.computeMonthlyThemeProgress(25000, ref);
  assert.equal(p3.achievedTier, 3);
  assert.equal(p3.isCompleted, true);
  assert.equal(p3.progressPercent, 100);

  // 해당 KST 월 기록만 합산
  const monthlyM = monthlyThemeMod.computeMonthlyWalkDistanceM(
    [
      { distance_m: 3200, ended_at: '2026-12-20T05:00:00Z' },
      { distance_m: 4800, ended_at: '2026-12-21T05:00:00Z' },
      { distance_m: 9999, ended_at: '2026-11-25T05:00:00Z' },
    ],
    new Date('2026-12-21T12:00:00Z')
  );
  assert.equal(monthlyM, 8000);
});

test('9. trackLayout: 인접 거리 6명 동시 배치 시 최소 이격 거리(46px) 보장 및 안전 여백 클램핑', () => {
  const clustered = [
    { user_id: 'u1', rank: 1, total_distance_m: 12200, partner_name: '몽이', partner_emoji: '🐶' },
    { user_id: 'u2', rank: 2, total_distance_m: 12150, partner_name: '초코', partner_emoji: '🐕' },
    { user_id: 'u3', rank: 3, total_distance_m: 12100, partner_name: '두부', partner_emoji: '🐩' },
    { user_id: 'me', rank: 4, total_distance_m: 12050, partner_name: '토리', partner_emoji: '🦊' },
    { user_id: 'u5', rank: 5, total_distance_m: 12020, partner_name: '보리', partner_emoji: '🐕‍🦺' },
    { user_id: 'u6', rank: 6, total_distance_m: 12000, partner_name: '쿠키', partner_emoji: '🧸' },
  ];

  const layout = trackLayoutMod.computeTrackLayout(clustered, 'me', 25000);
  assert.equal(layout.length, 6);

  // 모든 쌍의 유클리드 거리가 DEFAULT_MIN_SEPARATION_PX(46px) 이상 (부동소수 오차 0.5px 허용)
  for (let i = 0; i < layout.length; i++) {
    // 뷰포트 안전 여백(0~100% 안쪽) 확인
    assert.ok(layout[i].xPct >= 9 && layout[i].xPct <= 91, `xPct out of safe bounds: ${layout[i].xPct}`);
    assert.ok(layout[i].yPct >= 10 && layout[i].yPct <= 90, `yPct out of safe bounds: ${layout[i].yPct}`);

    for (let j = i + 1; j < layout.length; j++) {
      const dist = Math.hypot(layout[i].x - layout[j].x, layout[i].y - layout[j].y);
      assert.ok(
        dist >= trackLayoutMod.DEFAULT_MIN_SEPARATION_PX - 0.5,
        `Pair (${layout[i].entry.user_id}, ${layout[j].entry.user_id}) too close: ${dist.toFixed(2)}px`
      );
    }
  }

  // 완전 동일 거리(0m) 출발선 3명도 겹치지 않고 안전 분산
  const sameStart = [
    { user_id: 's1', rank: 1, total_distance_m: 0, partner_name: '하나', partner_emoji: '🐶' },
    { user_id: 's2', rank: 2, total_distance_m: 0, partner_name: '둘', partner_emoji: '🐕' },
    { user_id: 's3', rank: 3, total_distance_m: 0, partner_name: '셋', partner_emoji: '🧸' },
  ];
  const startLayout = trackLayoutMod.computeTrackLayout(sameStart, 's2', 25000);
  for (let i = 0; i < startLayout.length; i++) {
    for (let j = i + 1; j < startLayout.length; j++) {
      const dist = Math.hypot(startLayout[i].x - startLayout[j].x, startLayout[i].y - startLayout[j].y);
      assert.ok(dist >= trackLayoutMod.DEFAULT_MIN_SEPARATION_PX - 0.5);
    }
  }
});

test('10. trackLayout: 발자국 3~4스텝 잔상 좌표(0~100%)·크기/투명도 감쇠·0km 출발선 클램핑', () => {
  // 중간 진행 구간(t=0.6): 4스텝 생성 및 크기/투명도 단조 감소 검증
  const mySteps = trackLayoutMod.getTrailSteps(0.6, { stepCount: 4, offsetX: 12, offsetY: -8 });
  assert.equal(mySteps.length, 4);
  for (let i = 0; i < mySteps.length; i++) {
    const s = mySteps[i];
    assert.ok(s.xPct > 0 && s.xPct < 100, `step ${i} xPct out of range: ${s.xPct}`);
    assert.ok(s.yPct > 0 && s.yPct < 100, `step ${i} yPct out of range: ${s.yPct}`);
    if (i > 0) {
      assert.ok(s.sizePx < mySteps[i - 1].sizePx, 'sizePx should strictly decrease');
      assert.ok(s.opacity < mySteps[i - 1].opacity, 'opacity should strictly decrease');
      assert.ok(s.t < mySteps[i - 1].t, 'trail progress t should step backwards');
    }
  }

  // 라이벌 3스텝 검증
  const rivalSteps = trackLayoutMod.getTrailSteps(0.45, { stepCount: 3 });
  assert.equal(rivalSteps.length, 3);

  // 0km 출발선(t=0.03) 클램핑: 음수 t/좌표 이탈 없이 최소 1스텝 안전 유지
  const startSteps = trackLayoutMod.getTrailSteps(0.03, { stepCount: 4 });
  assert.ok(startSteps.length >= 1 && startSteps.length <= 2);
  for (const s of startSteps) {
    assert.ok(s.t >= 0.004 && s.t <= 1);
    assert.ok(s.xPct > 0 && s.xPct < 100);
    assert.ok(s.yPct > 0 && s.yPct < 100);
  }
});

test.after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('11. newYearChallenge: 2027 KST 신년 경계·1월 테마 자동 전환 및 0원 황금 프레임 해금', () => {
  const tDec31End = new Date('2026-12-31T14:59:59.999Z'); // 2026-12-31 23:59:59.999 KST
  const tJan01Start = new Date('2026-12-31T15:00:00.000Z'); // 2027-01-01 00:00:00.000 KST
  const tJan07End = new Date('2027-01-07T14:59:59.999Z'); // 2027-01-07 23:59:59.999 KST
  const tJan08Start = new Date('2027-01-07T15:00:00.000Z'); // 2027-01-08 00:00:00.000 KST

  // 12월 -> 1월 월간 테마 자동 전환 경계 검증
  assert.equal(monthlyThemeMod.getCurrentMonthlyTheme(tDec31End).month, 12);
  assert.equal(monthlyThemeMod.getCurrentMonthlyTheme(tJan01Start).month, 1);

  // 신년 챌린지 티저 / 활성 / 종료 경계 검증
  assert.equal(newYearMod.isNewYearTeaserActive(tDec31End), true);
  assert.equal(newYearMod.isNewYearChallengeActive(tDec31End), false);
  assert.equal(newYearMod.isNewYearChallengeActive(tJan01Start), true);
  assert.equal(newYearMod.isNewYearChallengeActive(tJan07End), true);
  assert.equal(newYearMod.isNewYearChallengeActive(tJan08Start), false);

  // 50m 이상 신년 주간 산책 1회 완료 시 0원 황금 프레임 해금
  assert.equal(newYearMod.hasCompletedNewYearWalk([{ distance_m: 1200, ended_at: tDec31End.toISOString() }]), false);
  assert.equal(newYearMod.hasCompletedNewYearWalk([{ distance_m: 30, ended_at: tJan01Start.toISOString() }]), false);
  assert.equal(newYearMod.hasCompletedNewYearWalk([{ distance_m: 500, ended_at: tJan01Start.toISOString() }]), true);

  const st = newYearMod.getNewYearChallengeState([{ distance_m: 500, ended_at: tJan01Start.toISOString() }], tJan01Start);
  assert.equal(st.phase, 'active');
  assert.equal(st.rewardUnlocked, true);
  assert.equal(st.frameId, 'frame_newyear_2027');
  assert.ok(cosmeticsMod.getEffectiveFrameClass(8, 'frame_newyear_2027').includes('ring-yellow-300'));
});

test('12. feedback: VITE_FEEDBACK_FORM_URL https:// 전용 보안 검증 및 안전 폴백', () => {
  assert.equal(
    feedbackMod.sanitizeFeedbackFormUrl('https://forms.gle/walkkingBeta2027'),
    'https://forms.gle/walkkingBeta2027'
  );
  assert.equal(
    feedbackMod.sanitizeFeedbackFormUrl('  https://docs.google.com/forms/d/e/123/viewform  '),
    'https://docs.google.com/forms/d/e/123/viewform'
  );
  assert.equal(feedbackMod.sanitizeFeedbackFormUrl('http://forms.gle/insecure'), null);
  assert.equal(feedbackMod.sanitizeFeedbackFormUrl('javascript:alert(1)'), null);
  assert.equal(feedbackMod.sanitizeFeedbackFormUrl('data:text/html,<h1>x</h1>'), null);
  assert.equal(feedbackMod.sanitizeFeedbackFormUrl('https://user:pass@forms.gle/abc'), null);
  assert.equal(feedbackMod.sanitizeFeedbackFormUrl(''), null);
  assert.equal(feedbackMod.sanitizeFeedbackFormUrl(undefined), null);
  assert.equal(feedbackMod.sanitizeFeedbackFormUrl('https://forms.gle/' + 'a'.repeat(500)), null);
});

test('13. referral: 신년 딥링크(?event=ny2027&ref=) 화이트리스트·정규식 XSS 차단 검증', () => {
  assert.deepEqual(
    referralMod.parseEntryParams('?event=ny2027&ref=ny2027_ig_feed'),
    { event: 'ny2027', ref: 'ny2027_ig_feed' }
  );
  assert.deepEqual(
    referralMod.parseEntryParams('?event=NY2027&ref=partner_01'),
    { event: 'ny2027', ref: 'partner_01' }
  );
  // 화이트리스트 외 event 차단
  assert.deepEqual(
    referralMod.parseEntryParams('?event=evil_event&ref=beta_dog_friend'),
    { event: null, ref: 'beta_dog_friend' }
  );
  // XSS 및 길이 초과(33자) ref 차단
  assert.equal(referralMod.parseEntryParams('?ref=<script>alert(1)</script>').ref, null);
  assert.equal(referralMod.parseEntryParams('?ref=javascript:alert(1)').ref, null);
  assert.equal(referralMod.parseEntryParams('?ref=' + 'a'.repeat(33)).ref, null);
  assert.equal(referralMod.parseEntryParams('').ref, null);
  assert.equal(referralMod.parseEntryParams(undefined).event, null);
});

test('14. newYearLifecycle: 12/31->1/1->1/7->1/8 KST 자정 전환 및 1월 호수공원 5/15/25km 리허설', () => {
  const tDec31 = new Date('2026-12-31T23:59:59+09:00');
  const tJan01 = new Date('2027-01-01T00:00:00+09:00');
  const tJan07 = new Date('2027-01-07T23:59:59+09:00');
  const tJan08 = new Date('2027-01-08T00:00:00+09:00');

  const decTheme = monthlyThemeMod.getCurrentMonthlyTheme(tDec31);
  const janTheme = monthlyThemeMod.getCurrentMonthlyTheme(tJan01);
  assert.equal(decTheme.month, 12);
  assert.equal(janTheme.month, 1);

  // 1월 1일 자정 전환: 티저 -> 활성, 1월 8일 자정: 활성 -> 종료
  assert.equal(newYearMod.getNewYearChallengeState([], tDec31).phase, 'teaser');
  assert.equal(newYearMod.getNewYearChallengeState([], tJan01).phase, 'active');
  assert.equal(newYearMod.getNewYearChallengeState([], tJan07).phase, 'active');
  assert.equal(newYearMod.getNewYearChallengeState([], tJan08).phase, 'ended');

  // 1월 1일 산책 500m 완료 후 1월 8일 종료 시점에도 획득 보상(rewardUnlocked)은 영구 유지
  const janWalks = [{ distance_m: 500, ended_at: '2027-01-01T09:15:00+09:00' }];
  assert.equal(newYearMod.getNewYearChallengeState(janWalks, tJan08).rewardUnlocked, true);

  // 1월 호수공원 테마 3단계(5km / 15km / 25km) 진행률 검증
  assert.equal(monthlyThemeMod.computeMonthlyThemeProgress(0, tJan01).achievedTier, 0);
  assert.equal(monthlyThemeMod.computeMonthlyThemeProgress(5000, tJan01).achievedTier, 1);
  assert.equal(monthlyThemeMod.computeMonthlyThemeProgress(15000, tJan01).achievedTier, 2);
  assert.equal(monthlyThemeMod.computeMonthlyThemeProgress(25000, tJan01).achievedTier, 3);
});

test('15. yearlyThemes: 1~12월 전체 12개월 테마 무결성 및 1월->2월 롯데월드타워 자정 자동 전환', () => {
  for (let m = 1; m <= 12; m++) {
    const mm = String(m).padStart(2, '0');
    const theme = monthlyThemeMod.getCurrentMonthlyTheme(new Date(`2027-${mm}-15T12:00:00+09:00`));
    assert.equal(theme.month, m);
    assert.ok(theme.title && theme.title.length >= 2, `Month ${m} title missing`);
    assert.equal(theme.stages.length, 3); assert.equal(theme.stages[0].targetM, 5000); assert.equal(theme.stages[2].targetM, 25000);
    const p3 = monthlyThemeMod.computeMonthlyThemeProgress(25000, new Date(`2027-${mm}-15T12:00:00+09:00`));
    assert.equal(p3.achievedTier, 3);
  }
  const tJanEnd = new Date('2027-01-31T23:59:59+09:00');
  const tFebStart = new Date('2027-02-01T00:00:00+09:00');
  assert.equal(monthlyThemeMod.getCurrentMonthlyTheme(tJanEnd).month, 1);
  assert.equal(monthlyThemeMod.getCurrentMonthlyTheme(tFebStart).month, 2);
});

test('16. referralAttribution: resolveInitialReferralSource 최초 1회 불변·덮어쓰기 차단 및 XSS 방어', () => {
  // 최초 가입 시 유효한 ref 채택
  assert.equal(referralMod.resolveInitialReferralSource(null, 'ny2027_ig_feed'), 'ny2027_ig_feed');
  assert.equal(referralMod.resolveInitialReferralSource(undefined, 'partner_01'), 'partner_01');
  // 기존 referral_source가 있으면 새 ref가 들어와도 절대 덮어쓰지 않음 (1st-touch 불변)
  assert.equal(referralMod.resolveInitialReferralSource('ny2027_cafe', 'partner_09'), 'ny2027_cafe');
  // XSS / 공백 / 33자 초과 입력 차단
  assert.equal(referralMod.resolveInitialReferralSource(null, '<img src=x>'), null);
  assert.equal(referralMod.resolveInitialReferralSource(null, 'bad ref with space'), null);
  assert.equal(referralMod.resolveInitialReferralSource(null, 'x'.repeat(33)), null);
  assert.equal(referralMod.resolveInitialReferralSource(null, ''), null);
});

test('17. newYearResolution: 2027 새해 산책 다짐 4종 프리셋 무결성 및 비정상 ID 안전 차단', () => {
  assert.equal(resolutionMod.NEW_YEAR_RESOLUTIONS.length, 4);
  const ids = resolutionMod.NEW_YEAR_RESOLUTIONS.map((r) => r.id);
  assert.deepEqual(ids, ['km100', 'daily15', 'lake5', 'healthy']);
  assert.equal(resolutionMod.formatResolutionBadge('km100'), '🔥 2027 다짐 · 올해는 100km 도전!');
  assert.equal(resolutionMod.formatResolutionBadge('lake5'), '🌊 2027 다짐 · 호수공원 5바퀴 완주!');
  // XSS / 미등록 ID / 빈 값 안전 차단
  assert.equal(resolutionMod.getResolutionById('<script>alert(1)</script>'), null);
  assert.equal(resolutionMod.formatResolutionBadge('unknown_id'), null);
  assert.equal(resolutionMod.formatResolutionBadge(null), null);
  assert.equal(resolutionMod.formatResolutionBadge(''), null);
});

test('18. newYearCountdown: KST 자정 D-Day 카운트다운 (12/29 -> 12/31 23:59 -> 1/1 00:00 전환)', () => {
  // 2026-12-29 15:00 KST -> 2일 9시간 00분 남음
  const cD2 = newYearMod.getNewYearCountdown(new Date('2026-12-29T15:00:00+09:00'));
  assert.equal(cD2.isStarted, false);
  assert.equal(cD2.days, 2);
  assert.equal(cD2.hours, 9);
  assert.equal(cD2.minutes, 0);
  assert.equal(cD2.badgeText, 'D-2 · 09시간 00분 남음');

  // 2026-12-31 23:59 KST -> 오늘 자정 오픈 · 00시간 01분 남음
  const cLastMin = newYearMod.getNewYearCountdown(new Date('2026-12-31T23:59:00+09:00'));
  assert.equal(cLastMin.isStarted, false);
  assert.equal(cLastMin.days, 0);
  assert.equal(cLastMin.hours, 0);
  assert.equal(cLastMin.minutes, 1);
  assert.equal(cLastMin.badgeText, '오늘 자정 오픈 · 00시간 01분 남음');

  // 2027-01-01 00:00 KST -> 자동 오픈 전환
  const cOpen = newYearMod.getNewYearCountdown(new Date('2027-01-01T00:00:00+09:00'));
  assert.equal(cOpen.isStarted, true);
  assert.equal(cOpen.totalRemainingMs, 0);
  assert.equal(cOpen.badgeText, '🎉 2027 신년 오픈!');

  // Invalid Date 안전 폴백
  const cInvalid = newYearMod.getNewYearCountdown(new Date('invalid-date'));
  assert.equal(cInvalid.isStarted, false);
  assert.equal(cInvalid.totalRemainingMs, 0);
});

test('19. authCallback: 전용 /auth/callback URL 생성 및 query/hash 오류 파라미터 파싱', () => {
  assert.equal(
    authCallbackMod.buildAuthCallbackUrl('https://walking-taupe.vercel.app'),
    'https://walking-taupe.vercel.app/auth/callback'
  );
  assert.equal(
    authCallbackMod.buildAuthCallbackUrl('https://walking-taupe.vercel.app///'),
    'https://walking-taupe.vercel.app/auth/callback'
  );

  // Query string 에러 + 이메일 힌트 매핑
  const qErr = authCallbackMod.parseOAuthCallbackParams(
    '?error=server_error&error_code=unexpected_failure&error_description=Error+getting+user+email+from+external+provider',
    ''
  );
  assert.equal(qErr.error, 'server_error');
  assert.equal(qErr.errorCode, 'unexpected_failure');
  assert.ok(qErr.errorMessage.includes('unexpected_failure'));
  assert.ok(qErr.errorMessage.includes('Error getting user email'));
  assert.ok(qErr.hint && qErr.hint.includes('이메일'));

  // Hash 에러 + access_denied 힌트 매핑
  const hErr = authCallbackMod.parseOAuthCallbackParams(
    '',
    '#error=access_denied&error_description=User+cancelled+login'
  );
  assert.equal(hErr.error, 'access_denied');
  assert.ok(hErr.errorMessage.includes('access_denied'));
  assert.ok(hErr.hint && hErr.hint.includes('취소'));
});

test('20. authCallback: 정상 PKCE ?code= 추출 및 빈 URL 안전 처리', () => {
  const ok = authCallbackMod.parseOAuthCallbackParams('?code=pkce_code_12345', '');
  assert.equal(ok.code, 'pkce_code_12345');
  assert.equal(ok.errorMessage, null);
  assert.equal(ok.hint, null);

  const empty = authCallbackMod.parseOAuthCallbackParams('', '');
  assert.equal(empty.code, null);
  assert.equal(empty.errorMessage, null);
});

test('21. uiTheme: 기본값 밝고 심플한 모드(simple) 보장 및 dark 토글 무결성', () => {
  assert.equal(uiThemeMod.DEFAULT_UI_THEME, 'simple');
  assert.equal(uiThemeMod.sanitizeUiTheme(null), 'simple');
  assert.equal(uiThemeMod.sanitizeUiTheme('invalid'), 'simple');
  assert.equal(uiThemeMod.sanitizeUiTheme('dark'), 'dark');
  assert.equal(uiThemeMod.getNextUiTheme('simple'), 'dark');
  assert.equal(uiThemeMod.getNextUiTheme('dark'), 'simple');
});
