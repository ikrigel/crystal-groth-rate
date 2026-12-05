/**
 * Full Auth.js configuration: Google sign-in, database adapter, JWT session
 * enrichment with the user's id, role and locale.
 *
 * Admin bootstrap: a Google account whose email is listed in `ADMIN_EMAILS`
 * is promoted to `admin` on every sign-in. Other accounts are `researcher`.
 */
import NextAuth from 'next-auth';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { eq } from 'drizzle-orm';
import { authConfig } from '@/auth.config';
import { getDb } from '@/db/client';
import { accounts, sessions, users, verificationTokens } from '@/db/schema';
import { adminEmails } from '@/lib/env';

export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  ...authConfig,
  adapter: DrizzleAdapter(getDb(), {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  callbacks: {
    ...authConfig.callbacks,

    /**
     * Runs on sign-in (when `user` is present) and on every token refresh.
     * On sign-in we apply the admin list and copy the database id, role and
     * locale into the token, so later requests need no database lookup.
     */
    async jwt({ token, user }) {
      if (user?.email) {
        const email = user.email.toLowerCase();
        const db = getDb();
        if (adminEmails().includes(email)) {
          // Promote configured administrators. Never demotes anyone.
          await db.update(users).set({ role: 'admin' }).where(eq(users.email, email));
        }
        const [row] = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (row) {
          token.id = row.id;
          token.role = row.role;
          token.locale = row.locale;
        }
      }
      return token;
    },

    /** Exposes id, role and locale on the session object the UI reads. */
    session({ session, token }) {
      session.user.id = String(token.id ?? '');
      session.user.role = (token.role as 'admin' | 'researcher') ?? 'researcher';
      session.user.locale = (token.locale as string) ?? 'en';
      return session;
    },
  },
}));
