/** Threads within this many px of the reading line count as already reached. */
const TOLERANCE = 4;

/**
 * Index of the next top-level thread below the reading line, or -1 if none.
 * `pendingIndex` is the thread an in-flight smooth scroll is heading to, so
 * quick repeated taps keep advancing instead of re-targeting the same thread.
 * The first thread also counts as reached when it starts above `firstReadBy`:
 * at the top of the page it is already being read without touching the line.
 */
export function findNextThread(
  tops: number[],
  line: number,
  pendingIndex = -1,
  firstReadBy = line
): number {
  const next = tops.findIndex(
    (top, i) => top > (i === 0 ? Math.max(line, firstReadBy) : line) + TOLERANCE
  );
  if (pendingIndex < 0) return next;
  const afterPending = pendingIndex + 1;
  if (afterPending >= tops.length) return -1;
  return Math.max(next, afterPending);
}
