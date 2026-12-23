import { NextResponse, type NextRequest } from 'next/server';

const FALLBACK_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id';
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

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

function getAllowedHostSet(req: NextRequest): Set<string> {
  const allowed = new Set<string>();
  const addHost = (raw?: string | null) => {
    const clean = String(raw || '').split(',')[0]?.trim().toLowerCase();
    if (clean) allowed.add(clean);
  };
  addHost(req.headers.get('host'));
  addHost(req.headers.get('x-forwarded-host'));
  try {
    addHost(new URL(FALLBACK_SITE_URL).host);
  } catch {
    // ignore invalid fallback URL
  }
  return allowed;
}

function isProtectedAdminApi(pathname: string): boolean {
  return pathname.startsWith('/api/admin/') || pathname.startsWith('/api/event-panel/');
}

function isProtectedAdminPage(pathname: string): boolean {
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/panel-kegiatan/') ||
    pathname === '/kontributor' ||
    pathname.startsWith('/kontributor/') ||
    pathname === '/login'
  );
}

function applySecurityHeaders(res: NextResponse, privateNoIndex: boolean): NextResponse {
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'SAMEORIGIN');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (privateNoIndex) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.headers.set('Cache-Control', 'private, no-store, max-age=0');
  }
  return res;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Proteksi CSRF (Origin & Sec-Fetch-Site) pada seluruh mutasi API Admin & Panel Kegiatan
  if (isProtectedAdminApi(pathname)) {
    if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      const fetchSite = (req.headers.get('sec-fetch-site') || '').toLowerCase();
      if (fetchSite === 'cross-site') {
        return NextResponse.json(
          { error: 'Permintaan lintas domain (cross-site) ditolak demi keamanan.' },
          { status: 403 }
        );
      }

      const origin = req.headers.get('origin');
      if (origin) {
        try {
          const originHost = new URL(origin).host.toLowerCase();
          const allowedHosts = getAllowedHostSet(req);
          if (!allowedHosts.has(originHost)) {
            return NextResponse.json(
              { error: 'Origin permintaan tidak diizinkan.' },
              { status: 403 }
            );
          }
        } catch {
          return NextResponse.json({ error: 'Header Origin tidak valid.' }, { status: 403 });
        }
      }
    }
    return applySecurityHeaders(NextResponse.next(), true);
  }

  // Biarkan API lain lewat dengan header keamanan dasar
  if (pathname.startsWith('/api/')) {
    return applySecurityHeaders(NextResponse.next(), pathname.startsWith('/api/public/events/'));
  }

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

  return applySecurityHeaders(NextResponse.next(), isProtectedAdminPage(pathname));
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|uploads|images|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)',
  ],
};
