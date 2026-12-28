/**
 * Cloudflare Pages Functions: /share/[region]/[partner]/[km]
 * 카카오톡·당근·인스타 공유 시 동적 OG 메타 태그를 서버리스(무료)로 주입합니다.
 * - v1.3.2: 선택적 신년 챌린지(event=ny2027) 지원 + 길이 제한 및 XSS 이스케이프 강화
 */
interface PagesContext {
  request: Request;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const region = url.searchParams.get('region') || '전국';
  const partner = url.searchParams.get('partner') || '우리 강아지';
  const km = url.searchParams.get('km') || '3.0';
  const rank = url.searchParams.get('rank') || '1';
  const rawEvent = (url.searchParams.get('event') || '').trim().toLowerCase().slice(0, 24);
  const isNy2027 = rawEvent === 'ny2027';

  const safe = (v: string, maxLen = 48) =>
    String(v ?? '')
      .slice(0, maxLen)
      .replace(/[<>"'&]/g, (c) =>
        ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' }[c] || c)
      );

  const safeRegion = safe(region, 20);
  const safePartner = safe(partner, 28);
  const safeKm = safe(km, 12);
  const safeRank = safe(rank, 8);

  const title = isNy2027
    ? `🌅 2027 새해 첫 산책 완주! ${safePartner} ${safeKm}km (${safeRegion} ${safeRank}위)`
    : `🐾 ${safeRegion} 산책왕 ${safeRank}위 도전! (${safePartner} ${safeKm}km)`;
  const desc = isNy2027
    ? '2027 신년 첫 주 한정 0원 황금 프레임 해금 중! 집 주소·경로 비저장 안심 전국 산책 랭킹에 1초 만에 참여하세요.'
    : '집 주소·경로 비저장 안심 산책 랭킹 — 설치 없이 1초 만에 전국 주간 순위와 월간 테마에 도전하세요!';

  const ogQuery = new URLSearchParams({
    district: region.slice(0, 20),
    partner: partner.slice(0, 28),
    dist: km.slice(0, 12),
    rank: rank.slice(0, 8),
  });
  if (isNy2027) ogQuery.set('event', 'ny2027');
  const ogImageUrl = `${url.origin}/api/og?${ogQuery.toString()}`;

  const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:image" content="${safe(ogImageUrl, 240)}" />
  <meta property="og:url" content="${safe(url.href, 240)}" />
  <meta http-equiv="refresh" content="0;url=/" />
</head>
<body style="background:#020617;color:#fff;font-family:sans-serif;text-align:center;padding:48px;">
  <p>${title}</p>
  <a href="/" style="color:#fbbf24;">산책왕 앱으로 이동하기</a>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=UTF-8',
      'cache-control': 'public, max-age=300',
    },
  });
}
