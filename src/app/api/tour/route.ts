/**
 * `/api/tour`: onboarding state. GET returns the checklist and "what's new";
 * POST performs one action (complete a manual task, hide or show the guide,
 * or acknowledge the release notes). Bodies are validated with Zod.
 */
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { actorFromSession, errorResponse, unauthorized } from '@/lib/api';
import { isManualStepId } from '@/lib/tour/steps';
import { loadTour, markWhatsNewSeen, recordManualStep, setGuideDismissed } from '@/lib/tour/service';
import { APP_VERSION } from '@/lib/version';

/** Accepted POST bodies, one per action. */
const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('complete'), step: z.string().min(1).max(64) }),
  z.object({ action: z.literal('dismiss') }),
  z.object({ action: z.literal('restore') }),
  z.object({ action: z.literal('seen') }),
]);

/** Returns the signed-in user's guide state. */
export async function GET() {
  const actor = await actorFromSession();
  if (!actor) return unauthorized();
  try {
    return NextResponse.json(await loadTour(actor, APP_VERSION));
  } catch (err) {
    return errorResponse(err);
  }
}

/** Performs one guide action for the signed-in user. */
export async function POST(request: Request) {
  const actor = await actorFromSession();
  if (!actor) return unauthorized();

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

  try {
    const body = parsed.data;
    switch (body.action) {
      case 'complete':
        if (!isManualStepId(body.step)) return NextResponse.json({ error: 'Unknown task' }, { status: 400 });
        await recordManualStep(actor, body.step);
        break;
      case 'dismiss':
        await setGuideDismissed(actor, true);
        break;
      case 'restore':
        await setGuideDismissed(actor, false);
        break;
      case 'seen':
        await markWhatsNewSeen(actor, APP_VERSION);
        break;
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
