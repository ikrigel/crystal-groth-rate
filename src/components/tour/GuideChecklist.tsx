'use client';

/**
 * The "Getting started" checklist on the dashboard. Each task links to where
 * it is done; completed tasks show a tick. The guide can be hidden and shown
 * again, and the choice is saved per user.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { TourView } from '@/lib/tour/service';
import { postTour } from './postTour';

/**
 * @param props.view guide state from the server
 */
export function GuideChecklist({ view }: { view: TourView }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dismissed, setDismissed] = useState(view.dismissed);
  const { status } = view;

  /** Hides or shows the guide, then refreshes server data. */
  const toggle = (action: 'dismiss' | 'restore') => {
    setDismissed(action === 'dismiss');
    startTransition(async () => {
      await postTour({ action });
      router.refresh();
    });
  };

  return (
    <section aria-labelledby="guide-heading" className="flex flex-col gap-3 rounded-md border border-slate-200 p-4 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="guide-heading" className="font-medium">
          Getting started · {status.completed} of {status.total} done
        </h2>
        {dismissed ? (
          <button type="button" disabled={pending} onClick={() => toggle('restore')} className="min-h-11 rounded-md px-3 text-sm text-indigo-600 underline">
            Show guide
          </button>
        ) : (
          <button type="button" disabled={pending} onClick={() => toggle('dismiss')} className="min-h-11 rounded-md px-3 text-sm text-slate-600 underline dark:text-slate-300">
            Hide guide
          </button>
        )}
      </div>

      {dismissed ? (
        <p className="text-sm text-slate-500">The guide is hidden. Show it again any time.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {status.steps.map((s) => (
            <li key={s.id} className="flex items-start gap-3">
              <span aria-hidden className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${s.done ? 'bg-emerald-600 text-white' : 'border border-slate-400 text-slate-500'}`}>
                {s.done ? '✓' : ''}
              </span>
              <div className="flex flex-col">
                <Link href={s.href} className={`min-h-11 inline-flex items-center font-medium ${s.done ? 'text-slate-500 line-through' : 'text-indigo-600 underline'}`}>
                  {s.title}
                  <span className="sr-only">{s.done ? ' (done)' : ''}</span>
                </Link>
                <p className="text-sm text-slate-600 dark:text-slate-300">{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {!dismissed && status.allDone && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">You have finished the guide. Well done.</p>
      )}
    </section>
  );
}
