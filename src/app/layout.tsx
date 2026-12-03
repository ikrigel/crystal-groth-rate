import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { APP_NAME, APP_VERSION } from '@/lib/version';

/** Page metadata; the title includes the live app version. */
export const metadata: Metadata = {
  title: `${APP_NAME} v${APP_VERSION}`,
  description: 'Formula builder and simulation for crystal growth research.',
};

/**
 * Root layout: wraps every page. Pages set their own header/footer through
 * the `(app)` route group layout so the landing page stays minimal.
 *
 * @param props.children the matched page
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
