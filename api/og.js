/**
 * 나는야 산책왕이될꺼야 v1.2.1 동적 OG 공유 카드 생성기 (Vercel Serverless Function)
 * - 외부 폰트/이미지/패키지 의존성 0개, 1200x630 순수 SVG 반환 (서버 저장 0 Bytes)
 * - XSS 방지 HTML/XML 엔티티 이스케이프 적용
 */

function escapeXml(raw) {
  return String(raw ?? '')
    .slice(0, 48)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderOgSvg(params = {}) {
  const partner = escapeXml(params.partner || '두부 & 보리');
  const dist = escapeXml(params.dist || '12.40');
  const rank = escapeXml(params.rank || '1');
  const district = escapeXml(params.district || '고양시 일산동구');
  const level = escapeXml(params.level || 'Lv.3 🌳 공원 단골손님');
  const dateBadge = escapeXml(params.date || '12.20');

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
  <rect x="36" y="36" width="1128" height="558" rx="36" fill="none" stroke="#334155" stroke-width="3"/>

  <!-- 상단 브랜드 & 위치 안심 배지 -->
  <text x="84" y="114" fill="#fbbf24" font-family="sans-serif" font-size="30" font-weight="800">👑 나는야 산책왕이될꺼야 · v1.2</text>
  <rect x="760" y="76" width="356" height="48" rx="24" fill="#064e3b" stroke="#34d399" stroke-width="2"/>
  <text x="938" y="108" text-anchor="middle" fill="#a7f3d0" font-family="sans-serif" font-size="22" font-weight="700">🔒 집 주소·경로 비저장 안심</text>

  <!-- 지역 & 6단계 오리지널 계급 -->
  <text x="84" y="186" fill="#94a3b8" font-family="sans-serif" font-size="28" font-weight="700">${district} 주간 산책왕 랭킹</text>
  <rect x="84" y="212" width="430" height="54" rx="27" fill="#1e293b" stroke="#fbbf24" stroke-width="2"/>
  <text x="114" y="248" fill="#fde68a" font-family="sans-serif" font-size="26" font-weight="800">${level}</text>

  <!-- 파트너 이름 & 핵심 기록 -->
  <text x="84" y="360" fill="#f8fafc" font-family="sans-serif" font-size="64" font-weight="900">${partner}</text>
  <text x="84" y="454" fill="url(#gold)" font-family="sans-serif" font-size="78" font-weight="900">${dist} km</text>
  <text x="470" y="454" fill="#38bdf8" font-family="sans-serif" font-size="44" font-weight="800">현재 ${rank}위</text>

  <!-- 하단 CTA -->
  <text x="84" y="544" fill="#cbd5e1" font-family="sans-serif" font-size="26" font-weight="600">앱 설치 없이 1초 참여 · 가상 호수공원 트랙 맵에서 우리 애 순위 확인하기 👉</text>

  <!-- 우측 하단 회전 완료 도장 (-10도) -->
  <g transform="translate(970, 395) rotate(-10)">
    <circle cx="0" cy="0" r="118" fill="#4c0519" fill-opacity="0.35" stroke="#fb7185" stroke-width="6"/>
    <circle cx="0" cy="0" r="102" fill="none" stroke="#fb7185" stroke-width="2" stroke-dasharray="8 6"/>
    <text x="0" y="-22" text-anchor="middle" fill="#fda4af" font-family="sans-serif" font-size="24" font-weight="900">🐾 산책 완료!</text>
    <text x="0" y="24" text-anchor="middle" fill="#ffe4e6" font-family="sans-serif" font-size="42" font-weight="900">${dateBadge}</text>
    <text x="0" y="60" text-anchor="middle" fill="#fb7185" font-family="sans-serif" font-size="16" font-weight="800" letter-spacing="2">WALKKING STAMP</text>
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
  });
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
  res.status(200).send(svg);
}
