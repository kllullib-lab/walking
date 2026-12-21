import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const checks = [];

function check(name, ok, detail, warnOnly = false) {
  const status = ok ? 'PASS' : warnOnly ? 'WARN' : 'FAIL';
  checks.push({ name, status, detail });
}

// 1. 핵심 파일 존재 확인
const requiredFiles = [
  'supabase/000_all_in_one_v12.sql',
  'supabase/007_v12_co_partners_and_cosmetics.sql',
  'public/manifest.webmanifest',
  'public/sw.js',
  'public/icons/icon-192.svg',
  'public/icons/icon-512.svg',
  'api/og.js',
  'vercel.json',
];
const missing = requiredFiles.filter((f) => !fs.existsSync(path.join(root, f)));
check(
  '필수 프로덕션 배포 자산 (8종)',
  missing.length === 0,
  missing.length === 0 ? '8/8 파일 완비' : `누락: ${missing.join(', ')}`
);

// 2. manifest.webmanifest JSON 유효성
try {
  const mf = JSON.parse(fs.readFileSync(path.join(root, 'public/manifest.webmanifest'), 'utf-8'));
  const valid = mf.display === 'standalone' && Array.isArray(mf.icons) && mf.icons.length >= 2;
  check('PWA manifest.webmanifest 유효성', valid, valid ? `name=${mf.short_name}, icons=${mf.icons.length}` : '필수 필드 누락');
} catch (e) {
  check('PWA manifest.webmanifest 유효성', false, e.message);
}

// 3. vercel.json JSON & 보안 헤더 확인
try {
  const vc = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf-8'));
  const sec = JSON.stringify(vc.headers || []);
  const valid = Array.isArray(vc.rewrites) && sec.includes('geolocation=(self)') && sec.includes('X-Frame-Options');
  check('vercel.json SPA·보안 헤더', valid, valid ? 'SPA rewrite + Permissions-Policy + X-Frame-Options 확인' : '보안 헤더 누락');
} catch (e) {
  check('vercel.json SPA·보안 헤더', false, e.message);
}

// 4. Zero Location Leak SQL 점검
const sql = fs.readFileSync(path.join(root, 'supabase/000_all_in_one_v12.sql'), 'utf-8');
const leakMatch = sql.match(/\b(latitude|longitude|polyline|geom|coordinates)\b/i);
check('Zero Location Leak (SQL)', !leakMatch, leakMatch ? `감지됨: ${leakMatch[0]}` : '위경도·경로 컬럼 0건');

// 5. 환경변수 상태 점검 (로컬 Demo 모드일 경우 WARN만 표시, 빌드 차단 안 함)
const envPath = path.join(root, '.env');
const envLocalPath = path.join(root, '.env.local');
const envRaw =
  (fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '') +
  '\n' +
  (fs.existsSync(envLocalPath) ? fs.readFileSync(envLocalPath, 'utf-8') : '');
const hasUrl = Boolean(process.env.VITE_SUPABASE_URL) || /VITE_SUPABASE_URL\s*=\s*https?:\/\//.test(envRaw);
const hasKey = Boolean(process.env.VITE_SUPABASE_ANON_KEY) || /VITE_SUPABASE_ANON_KEY\s*=\s*\S{20,}/.test(envRaw);
check(
  'Supabase 실환경 키 (.env / Vercel Env)',
  hasUrl && hasKey,
  hasUrl && hasKey
    ? 'VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY 설정됨 (실배포 가능)'
    : '미설정 → 로컬 Demo Mode로 동작 (Vercel 배포 전 환경변수 2개 입력 필요)',
  true
);

// 결과 출력
console.log('\n=== 나는야 산책왕이될꺼야 v1.2.1 실배포 사전점검 (Preflight) ===');
let failCount = 0;
let warnCount = 0;
for (const c of checks) {
  const icon = c.status === 'PASS' ? '✅' : c.status === 'WARN' ? '⚠️' : '❌';
  console.log(`${icon} [${c.status}] ${c.name} — ${c.detail}`);
  if (c.status === 'FAIL') failCount++;
  if (c.status === 'WARN') warnCount++;
}
console.log(`\n요약: PASS ${checks.length - failCount - warnCount} / WARN ${warnCount} / FAIL ${failCount}`);
if (failCount > 0) {
  process.exit(1);
}
console.log('PREFLIGHT_DEPLOY_READY_OK\n');
