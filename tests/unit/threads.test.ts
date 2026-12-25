import { describe, expect, it } from 'vitest';
import { findNextThread } from '@/lib/threads';

describe('findNextThread', () => {
  it('picks the first thread below the reading line', () => {
    expect(findNextThread([-300, -20, 180, 900], 60)).toBe(2);
  });

  it('skips the thread already sitting on the line, allowing for sub-pixel scroll', () => {
    expect(findNextThread([60.4, 500], 60)).toBe(1);
  });

  it('returns -1 when no thread remains', () => {
    expect(findNextThread([-900, -20], 60)).toBe(-1);
    expect(findNextThread([], 60)).toBe(-1);
  });

  it('skips a first thread already on screen, but not one below a long post', () => {
    expect(findNextThread([150, 700], 60, -1, 400)).toBe(1);
    expect(findNextThread([650, 1200], 60, -1, 400)).toBe(0);
  });

  it('advances past the pending thread on quick repeated taps', () => {
    expect(findNextThread([-20, 400, 900, 1400], 60, 1)).toBe(2);
    expect(findNextThread([-20, 400], 60, 1)).toBe(-1);
  });
});
