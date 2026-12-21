/**
 * Cloudflare Pages Functions: /share/[region]/[partner]/[km]
 * 카카오톡·당근·인스타 공유 시 동적 OG 메타 태그를 서버리스(무료)로 주입합니다.
 */
interface PagesContext {
  request: Request;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const region = url.searchParams.get('region') || '일산동구';
  const partner = url.searchParams.get('partner') || '우리 강아지';
  const km = url.searchParams.get('km') || '3.0';
  const rank = url.searchParams.get('rank') || '1';

  const safe = (v: string) =>
    v.replace(/[<>"'&]/g, (c) =>
      ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' }[c] || c)
    );

  const title = `🐾 ${safe(region)} 산책왕 ${safe(rank)}위 도전! (${safe(partner)} ${safe(km)}km)`;
  const desc = '집 주소·경로 비저장 안심 산책 랭킹 — 설치 없이 1초 만에 우리 동네 순위에 도전하세요!';

  const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:url" content="${safe(url.href)}" />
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
