/**
 * 나는야 산책왕이될꺼야 v1.3.2 동적 OG 공유 카드 생성기 (Vercel Serverless Function)
 * - 외부 폰트/이미지/패키지 의존성 0개, 1200x630 순수 SVG 반환 (서버 저장 0 Bytes)
 * - XSS 방지 HTML/XML 엔티티 이스케이프 및 선택적 신년 챌린지(event=ny2027) 지원
 */

function escapeXml(raw, maxLen = 48) {
  return String(raw ?? '')
    .slice(0, maxLen)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveEventMode(rawEvent) {
  const normalized = String(rawEvent ?? '').trim().toLowerCase().slice(0, 24);
  return normalized === 'ny2027' ? 'ny2027' : 'default';
}

export function renderOgSvg(params = {}) {
  const partner = escapeXml(params.partner || '두부 & 보리', 32);
  const dist = escapeXml(params.dist || '12.40', 12);
  const rank = escapeXml(params.rank || '1', 8);
  const district = escapeXml(params.district || '전국', 20);
  const level = escapeXml(params.level || 'Lv.3 🌳 공원 단골손님', 32);
  const dateBadge = escapeXml(params.date || '12.25', 12);
  const isNy2027 = resolveEventMode(params.event) === 'ny2027';

  const nyBadgeSvg = isNy2027
    ? `  <rect x="534" y="212" width="320" height="54" rx="27" fill="#78350f" fill-opacity="0.72" stroke="#fde047" stroke-width="2.5"/>
  <text x="694" y="248" text-anchor="middle" fill="#fef08a" font-family="sans-serif" font-size="24" font-weight="900">🌅 2027 새해 첫 산책</text>`
    : '';

  const stampStroke = isNy2027 ? '#fde047' : '#fb7185';
  const stampFill = isNy2027 ? '#451a03' : '#4c0519';
  const stampFillOpacity = isNy2027 ? '0.68' : '0.35';
  const stampTopColor = isNy2027 ? '#fef08a' : '#fda4af';
  const stampDateColor = isNy2027 ? '#ffffff' : '#ffe4e6';
  const stampTopLabel = isNy2027 ? '🌅 2027 새해 완주' : '🐾 산책 완료!';
  const stampBottomLabel = isNy2027 ? 'NEW YEAR 2027' : 'WALKKING STAMP';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="55%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="36" y="36" width="1128" height="558" rx="36" fill="none" stroke="${isNy2027 ? '#f59e0b' : '#334155'}" stroke-width="3"/>

  <!-- 상단 브랜드 & 위치 안심 배지 -->
  <text x="84" y="114" fill="#fbbf24" font-family="sans-serif" font-size="30" font-weight="800">👑 나는야 산책왕이될꺼야 · v1.3</text>
  <rect x="760" y="76" width="356" height="48" rx="24" fill="#064e3b" stroke="#34d399" stroke-width="2"/>
  <text x="938" y="108" text-anchor="middle" fill="#a7f3d0" font-family="sans-serif" font-size="22" font-weight="700">🔒 집 주소·경로 비저장 안심</text>

  <!-- 전국 랭킹 & 6단계 오리지널 계급 -->
  <text x="84" y="186" fill="#94a3b8" font-family="sans-serif" font-size="28" font-weight="700">${district} 주간 산책왕 랭킹</text>
  <rect x="84" y="212" width="430" height="54" rx="27" fill="#1e293b" stroke="#fbbf24" stroke-width="2"/>
  <text x="114" y="248" fill="#fde68a" font-family="sans-serif" font-size="26" font-weight="800">${level}</text>
${nyBadgeSvg}

  <!-- 파트너 이름 & 핵심 기록 -->
  <text x="84" y="360" fill="#f8fafc" font-family="sans-serif" font-size="64" font-weight="900">${partner}</text>
  <text x="84" y="454" fill="url(#gold)" font-family="sans-serif" font-size="78" font-weight="900">${dist} km</text>
  <text x="470" y="454" fill="#38bdf8" font-family="sans-serif" font-size="44" font-weight="800">현재 ${rank}위</text>

  <!-- 하단 CTA -->
  <text x="84" y="544" fill="#cbd5e1" font-family="sans-serif" font-size="26" font-weight="600">${isNy2027 ? '2027 신년 첫 주 0원 황금 프레임 한정 해금 · 지금 1초 만에 참여하기 👉' : '앱 설치 없이 1초 참여 · 가상 전국 테마 트랙 맵에서 우리 애 순위 확인하기 👉'}</text>

  <!-- 우측 하단 회전 완료 도장 (-10도) -->
  <g transform="translate(970, 395) rotate(-10)">
    <circle cx="0" cy="0" r="118" fill="${stampFill}" fill-opacity="${stampFillOpacity}" stroke="${stampStroke}" stroke-width="6"/>
    <circle cx="0" cy="0" r="102" fill="none" stroke="${stampStroke}" stroke-width="2" stroke-dasharray="8 6"/>
    <text x="0" y="-22" text-anchor="middle" fill="${stampTopColor}" font-family="sans-serif" font-size="${isNy2027 ? '21' : '24'}" font-weight="900">${stampTopLabel}</text>
    <text x="0" y="24" text-anchor="middle" fill="${stampDateColor}" font-family="sans-serif" font-size="42" font-weight="900">${dateBadge}</text>
    <text x="0" y="60" text-anchor="middle" fill="${stampStroke}" font-family="sans-serif" font-size="16" font-weight="800" letter-spacing="2">${stampBottomLabel}</text>
  </g>
</svg>`;
}

export default function handler(req, res) {
  const query = req?.query || {};
  const svg = renderOgSvg({
    partner: query.partner,
    dist: query.dist,
    rank: query.rank,
    district: query.district,
    level: query.level,
    date: query.date,
    event: query.event,
  });
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
  res.status(200).send(svg);
}
