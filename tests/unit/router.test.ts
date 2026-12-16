import { describe, expect, it } from 'vitest';
import { routePage } from '@/lib/router';

describe('routePage', () => {
  it('routes story list pages', () => {
    expect(routePage('https://news.ycombinator.com/')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/news?p=2')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/newest')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/front?day=2026-12-15')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/ask')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/show')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/jobs')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/from?site=github.com')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/submitted?id=dang')).toBe('stories');
    expect(routePage('https://news.ycombinator.com/favorites?id=dang')).toBe('stories');
  });

  it('routes item pages', () => {
    expect(routePage('https://news.ycombinator.com/item?id=50913048')).toBe('item');
  });

  it('routes comment stream pages', () => {
    expect(routePage('https://news.ycombinator.com/newcomments')).toBe('comments');
    expect(routePage('https://news.ycombinator.com/threads?id=dang')).toBe('comments');
    expect(routePage('https://news.ycombinator.com/favorites?id=dang&comments=t')).toBe('comments');
    expect(routePage('https://news.ycombinator.com/upvoted?id=dang&comments=t')).toBe('comments');
  });

  it('routes user profile pages only when id param is present', () => {
    expect(routePage('https://news.ycombinator.com/user?id=dang')).toBe('user');
    expect(routePage('https://news.ycombinator.com/user')).toBe('passthrough');
  });

  it('passes through unsupported routes natively', () => {
    expect(routePage('https://news.ycombinator.com/login?goto=news')).toBe('passthrough');
    expect(routePage('https://news.ycombinator.com/submit')).toBe('passthrough');
    expect(routePage('https://news.ycombinator.com/changepw')).toBe('passthrough');
    expect(routePage('https://news.ycombinator.com/dmca')).toBe('passthrough');
    expect(routePage('https://news.ycombinator.com/newsguidelines.html')).toBe('passthrough');
    expect(routePage('https://news.ycombinator.com/lists')).toBe('passthrough');
    expect(routePage('https://news.ycombinator.com/reply?id=123')).toBe('passthrough');
  });
});
