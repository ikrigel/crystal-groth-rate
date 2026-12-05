/**
 * Sign-in and sign-out buttons. Both are server actions: the form posts to the
 * server and Auth.js redirects, so no client-side JavaScript is needed.
 */
import { signIn, signOut } from '@/auth';

const BUTTON =
  'rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500';

/**
 * "Sign in with Google" button. After sign-in the user lands on `/dashboard`.
 *
 * @param props.label visible button text (localised by the caller)
 */
export function SignInButton({ label }: { label: string }) {
  return (
    <form
      action={async () => {
        'use server';
        await signIn('google', { redirectTo: '/dashboard' });
      }}
    >
      <button type="submit" className={BUTTON}>
        {label}
      </button>
    </form>
  );
}

/**
 * "Sign out" button. Ends the session and returns the visitor to the landing page.
 *
 * @param props.label visible button text
 */
export function SignOutButton({ label }: { label: string }) {
  return (
    <form
      action={async () => {
        'use server';
        await signOut({ redirectTo: '/' });
      }}
    >
      <button type="submit" className="text-sm text-slate-600 underline dark:text-slate-300">
        {label}
      </button>
    </form>
  );
}
