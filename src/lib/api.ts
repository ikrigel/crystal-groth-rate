/**
 * Helpers shared by API route handlers: resolve the signed-in actor and turn
 * service errors into JSON responses with the right status code.
 */
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import type { Actor } from '@/lib/rbac';
import { ForbiddenError, NotFoundError } from '@/lib/formulas/errors';

/**
 * Returns the signed-in actor, or null when nobody is signed in.
 */
export async function actorFromSession(): Promise<Actor | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return { id: session.user.id, role: session.user.role };
}

/** 401 response for requests without a session. */
export function unauthorized(): NextResponse {
  return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
}

/**
 * Maps a thrown error to a JSON response. Unknown errors are logged on the
 * server and reported as a generic 500, so internals are not exposed.
 */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
  if (err instanceof NotFoundError) return NextResponse.json({ error: err.message }, { status: 404 });
  console.error('Unhandled API error', err);
  return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
}
