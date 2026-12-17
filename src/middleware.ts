import { NextResponse, type NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // keep raw pathname if malformed URI sequence
  }

  // Strip trailing chat/markdown formatting & punctuation chars (e.g. WhatsApp *url*, %2A, ), _, ~, ., ,, ])
  const cleaned = decoded.replace(/[*_)~.,\]]+$/g, '');
  if (cleaned !== decoded && decoded.startsWith('/')) {
    const url = req.nextUrl.clone();
    url.pathname = cleaned && cleaned.startsWith('/') ? cleaned : '/';
    return NextResponse.redirect(url, 308);
  }

  if (/^\/(study-tracer|tracer|alumni)\/?$/i.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = '/tracer-study';
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|uploads|images|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)'],
};
