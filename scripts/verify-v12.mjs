import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const checks = [];

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

const srcFiles = walkFiles(path.join(root, 'src'), ['.ts', '.tsx', '.css']);
const sqlFiles = walkFiles(path.join(root, 'supabase'), ['.sql']);
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

// 1. 외부 지도 SDK 의존성 0건
const bannedDeps = ['leaflet', 'mapbox-gl', 'react-kakao-maps-sdk', '@googlemaps/js-api-loader', 'naver-maps'];
const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
const foundMapDeps = bannedDeps.filter((d) => d in allDeps);
checks.push({
  name: 'Zero Map SDK Dependencies',
  pass: foundMapDeps.length === 0,
  detail: foundMapDeps.length === 0 ? '외부 지도 SDK 0건' : `발견: ${foundMapDeps.join(', ')}`,
});

// 2. walks 테이블 위치/경로 컬럼 0건 (Zero Location Leak)
const sqlText = fs.readFileSync(path.join(root, 'supabase/000_all_in_one_v12.sql'), 'utf8');
const bannedSql = /\b(latitude|longitude|polyline|geom|geography|coordinates)\b/i;
checks.push({
  name: 'Zero Location Leak in SQL (001~008)',
  pass: !bannedSql.test(sqlText),
  detail: !bannedSql.test(sqlText) ? '위경도/경로 컬럼 0건' : '위치 관련 컬럼 발견',
});

// 3. v1.2 필수 SQL 객체 존재 확인
const requiredSqlTokens = [
  'co_partner_ids',
  'walks_co_partner_ids_max3',
  'equipped_frame', 'walk_cheers', 'cheer_neighbor',
  'get_partner_lifetime_stats',
  'get_weekly_track_goal',
  'get_weekly_leaderboard',
];
const missingSql = requiredSqlTokens.filter((t) => !sqlText.includes(t));
checks.push({
  name: 'v1.2 SQL Schema & RPC Completeness',
  pass: missingSql.length === 0,
  detail: missingSql.length === 0 ? `${requiredSqlTokens.length}종 SQL 객체 일치` : `누락: ${missingSql.join(', ')}`,
});

// 4. 구 NRC 문자열 잔존 0건
const nrcHits = [];
for (const f of srcFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  if (/\bNRC\b/i.test(txt)) nrcHits.push(path.relative(root, f));
}
checks.push({
  name: 'Zero Legacy NRC Strings',
  pass: nrcHits.length === 0,
  detail: nrcHits.length === 0 ? '구 NRC 문자열 0건' : `발견: ${nrcHits.join(', ')}`,
});

// 5. WalkPage window.alert 제거 및 백그라운드 복귀 lastCoordRef 초기화 확인
const walkPageTxt = fs.readFileSync(path.join(root, 'src/pages/WalkPage.tsx'), 'utf8');
const trackerTxt = fs.readFileSync(path.join(root, 'src/hooks/useWalkTracker.ts'), 'utf8');
const qaFixesOk =
  !/\balert\(/.test(walkPageTxt) &&
  trackerTxt.includes('if (awaySec >= 10)') &&
  trackerTxt.includes('lastCoordRef.current = null');
checks.push({
  name: '22시 QA 방어 패치 2건 반영',
  pass: qaFixesOk,
  detail: qaFixesOk ? 'WalkPage alert 0건 + 백그라운드 복귀 lastCoordRef 초기화 확인' : 'QA 패치 누락',
});

// 6. v1.2 5대 핵심 모듈 존재 확인
const requiredFiles = [
  'src/utils/levelSystem.ts',
  'src/utils/cosmetics.ts',
  'src/utils/stampSystem.ts',
  'src/components/TrackMapLeaderboard.tsx',
  'src/pages/ShopPage.tsx', 'src/components/GuestLoginModal.tsx', 'src/components/InAppBrowserBanner.tsx', 'src/utils/inAppBrowser.ts',
  'supabase/007_v12_co_partners_and_cosmetics.sql',
  'supabase/000_all_in_one_v12.sql',
];
const missingFiles = requiredFiles.filter((f) => !fs.existsSync(path.join(root, f)));
checks.push({
  name: 'v1.2 Core Module Presence',
  pass: missingFiles.length === 0,
  detail: missingFiles.length === 0 ? `${requiredFiles.length}개 핵심 모듈 완비` : `누락: ${missingFiles.join(', ')}`,
});

console.log(`=== WalkKing v${pkg.version} Integrity Audit ===`);
console.log(`Source files: ${srcFiles.length}, SQL files: ${sqlFiles.length}`);
let failed = 0;
for (const c of checks) {
  console.log(`${c.pass ? '[PASS]' : '[FAIL]'} ${c.name} — ${c.detail}`);
  if (!c.pass) failed++;
}
if (failed > 0) {
  console.error(`Audit failed with ${failed} issue(s).`);
  process.exit(1);
}
console.log('ALL_V12_CHECKS_PASSED');
