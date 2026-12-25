import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { findNextThread } from '@/lib/threads';

/** Space left above a thread after jumping to it. */
const GAP = 8;
/** How long a smooth scroll is treated as still heading to its target. */
const SCROLL_SETTLE_MS = 700;

interface NextThreadButtonProps {
  rootRef: RefObject<HTMLDivElement | null>;
}

/** Floating touch-only button that jumps to the next top-level thread. */
export function NextThreadButton({ rootRef }: NextThreadButtonProps) {
  const [hasNext, setHasNext] = useState(false);
  const pending = useRef({ index: -1, at: 0 });

  function getThreads(): HTMLElement[] {
    return Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('.hnr-comment-node[data-depth="0"]') ?? []
    );
  }

  /** Y position threads scroll to: just below the header when it is sticky. */
  function getLine(): number {
    const header = rootRef.current?.querySelector<HTMLElement>('.hnr-header');
    const sticky = header && getComputedStyle(header).position === 'sticky';
    return (sticky ? header.offsetHeight : 0) + GAP;
  }

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      const last = getThreads().at(-1);
      const atBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      setHasNext(
        Boolean(last) &&
          !atBottom &&
          findNextThread([last!.getBoundingClientRect().top], getLine()) !== -1
      );
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function cancelPending() {
      pending.current.index = -1;
    }
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('touchmove', cancelPending, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('touchmove', cancelPending);
    };
  }, []);

  function handleClick() {
    const threads = getThreads();
    const tops = threads.map((el) => el.getBoundingClientRect().top);
    const line = getLine();
    const now = Date.now();
    const inFlight = now - pending.current.at < SCROLL_SETTLE_MS ? pending.current.index : -1;
    const index = findNextThread(tops, line, inFlight, window.innerHeight / 2);
    if (index === -1) return;

    pending.current = { index, at: now };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: window.scrollY + tops[index]! - line,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }

  if (!hasNext) return null;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Next thread"
      title="Next thread"
      data-testid="next-thread-btn"
      class="hnr-next-thread"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
        <path
          d="M6 9l6 6 6-6"
          stroke="currentColor"
          stroke-width="2.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  );
}
