/**
 * Route protection (Next.js 16 "proxy", formerly middleware). Runs before
 * protected pages and redirects signed-out visitors to the landing page.
 * Uses the edge-safe config (no database access).
 */
import NextAuth from 'next-auth';
import { authConfig } from '@/auth.config';

const { auth } = NextAuth(authConfig);

export const proxy = auth;

/**
 * Only these paths run the proxy. The matcher must be literal strings so
 * Next.js can read it at build time.
 */
export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*'],
};
