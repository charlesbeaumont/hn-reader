import { describe, expect, it, vi } from 'vitest';
import { createLiveActionClient, isSignedActionUrl } from '@/lib/actions';

describe('actions', () => {
  it('identifies signed HN action URLs', () => {
    expect(isSignedActionUrl('https://news.ycombinator.com/vote?id=1&how=up&auth=abc')).toBe(true);
    expect(isSignedActionUrl('https://news.ycombinator.com/vote?id=1&how=up&goto=news')).toBe(false);
  });

  it('returns needsLogin when triggering unsigned URLs', async () => {
    const fetchMock = vi.fn();
    const client = createLiveActionClient(fetchMock as unknown as typeof fetch);
    const res = await client.triggerUrl('https://news.ycombinator.com/vote?id=1&how=up&goto=news');
    expect(res.ok).toBe(false);
    expect(res.needsLogin).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends GET with credentials and redirect manual for signed URLs', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 200, type: 'basic' });
    const client = createLiveActionClient(fetchMock as unknown as typeof fetch);
    const res = await client.triggerUrl('https://news.ycombinator.com/vote?id=1&how=up&auth=abc');
    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://news.ycombinator.com/vote?id=1&how=up&auth=abc',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
        redirect: 'manual',
      })
    );
  });

  it('posts form-encoded comment payload with hmac', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 302, type: 'opaqueredirect' });
    const client = createLiveActionClient(fetchMock as unknown as typeof fetch);
    const res = await client.submitComment(
      { action: 'comment', parent: '123', goto: 'item?id=123', hmac: 'deadbeef' },
      'Hello HN!'
    );
    expect(res.ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://news.ycombinator.com/comment');
    expect(init.method).toBe('POST');
    expect(init.body).toContain('parent=123');
    expect(init.body).toContain('hmac=deadbeef');
    expect(init.body).toContain('text=Hello+HN%21');
  });
});
