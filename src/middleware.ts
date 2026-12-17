import { NextResponse, type NextRequest } from 'next/server';

const FALLBACK_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id';

function isInternalHost(host: string): boolean {
  return /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(host);
}

function buildRedirectUrl(req: NextRequest, targetPathname: string): URL {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const hostHeader = req.headers.get('host')?.split(',')[0]?.trim();
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';

  let baseUrl = req.nextUrl.origin;
  if (forwardedHost && !isInternalHost(forwardedHost)) {
    baseUrl = `${forwardedProto}://${forwardedHost}`;
  } else if (hostHeader && !isInternalHost(hostHeader)) {
    baseUrl = `${forwardedProto}://${hostHeader}`;
  } else if (process.env.NODE_ENV === 'production') {
    baseUrl = FALLBACK_SITE_URL;
  }

  return new URL(`${targetPathname}${req.nextUrl.search}`, baseUrl);
}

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
    const targetPath = cleaned && cleaned.startsWith('/') ? cleaned : '/';
    return NextResponse.redirect(buildRedirectUrl(req, targetPath), 308);
  }

  if (/^\/(study-tracer|tracer|alumni)\/?$/i.test(pathname)) {
    return NextResponse.redirect(buildRedirectUrl(req, '/tracer-study'), 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|uploads|images|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)'],
};
