/**
 * Sends one guide action to `/api/tour`. Returns false on network or server
 * failure; callers treat the guide as non-critical and just skip the update.
 *
 * @param body the action, e.g. `{ action: 'complete', step: 'run-simulation' }`
 */
export async function postTour(body: Record<string, string>): Promise<boolean> {
  try {
    const res = await fetch('/api/tour', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  }
}
