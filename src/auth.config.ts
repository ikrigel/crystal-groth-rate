/**
 * Edge-safe Auth.js configuration.
 *
 * This file must NOT import the database. Middleware runs on the edge runtime,
 * so it uses this config alone. The full config with the database adapter is
 * in `src/auth.ts`.
 */
import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';

/** Path prefixes that require a signed-in user. */
export const PROTECTED_PREFIXES = ['/dashboard', '/admin'];

export const authConfig = {
  providers: [Google],
  // JWT sessions: no database lookup on every request.
  session: { strategy: 'jwt' },
  // Send errors and sign-in requests to the landing page.
  pages: { signIn: '/' },
  callbacks: {
    /**
     * Route guard used by middleware. Protected paths need a session; other
     * paths are public.
     */
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      const isProtected = PROTECTED_PREFIXES.some((p) => path.startsWith(p));
      if (!isProtected) return true;
      return !!auth?.user;
    },
  },
} satisfies NextAuthConfig;
