import { NextResponse, NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

// Simple in-memory rate limiter for the hackathon (Note: Vercel serverless might reset this often, but it meets the requirement)
const rateLimitCache = new Map<string, { count: number; timestamp: number }>();

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const ip = request.ip || request.headers.get('x-forwarded-for') || '127.0.0.1';

  // 1. Rate Limiting for Submit flows
  if (request.nextUrl.pathname.startsWith('/api/classify') || request.nextUrl.pathname.startsWith('/api/duplicate-check')) {
    const now = Date.now();
    const windowMs = 60000; // 1 minute
    const maxRequests = 5;

    let record = rateLimitCache.get(ip);

    if (!record || now - record.timestamp > windowMs) {
      record = { count: 1, timestamp: now };
    } else {
      record.count++;
    }

    rateLimitCache.set(ip, record);

    if (record.count > maxRequests) {
      return NextResponse.json({ error: 'Too many requests, please try again later.' }, { status: 429 });
    }
  }

  // 2. Supabase Authentication for /admin routes
  if (request.nextUrl.pathname.startsWith('/admin')) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            request.cookies.set({
              name,
              value,
              ...options,
            });
            response = NextResponse.next({
              request: {
                headers: request.headers,
              },
            });
            response.cookies.set({
              name,
              value,
              ...options,
            });
          },
          remove(name: string, options: CookieOptions) {
            request.cookies.set({
              name,
              value: '',
              ...options,
            });
            response = NextResponse.next({
              request: {
                headers: request.headers,
              },
            });
            response.cookies.set({
              name,
              value: '',
              ...options,
            });
          },
        },
      }
    );

    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      // Redirect to login if not authenticated
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/login';
      return NextResponse.redirect(redirectUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
