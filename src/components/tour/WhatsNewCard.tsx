'use client';

/**
 * "What's new" panel, shown once after an upgrade. "Got it" records the
 * acknowledgement so the panel does not return for this version.
 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { postTour } from './postTour';

/**
 * @param props.version release the notes describe
 * @param props.items short bullet points for that release
 */
export function WhatsNewCard({ version, items }: { version: string; items: readonly string[] }) {
  const router = useRouter();
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;

  /** Records the acknowledgement and hides the card at once. */
  const acknowledge = async () => {
    setHidden(true);
    await postTour({ action: 'seen' });
    router.refresh();
  };

  return (
    <section aria-labelledby="whats-new-heading" className="flex flex-col gap-2 rounded-md border border-indigo-300 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40">
      <h2 id="whats-new-heading" className="font-medium">What&apos;s new in v{version}</h2>
      <ul className="list-disc ps-5 text-sm">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      <button type="button" onClick={acknowledge} className="min-h-11 w-fit rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
        Got it
      </button>
    </section>
  );
}
