import type { CommentForm } from './types';

export interface ActionResult {
  ok: boolean;
  needsLogin?: boolean;
  error?: string;
}

export interface ActionClient {
  triggerUrl(url: string): Promise<ActionResult>;
  fetchReplyForm(replyUrl: string): Promise<CommentForm | null>;
  submitComment(form: CommentForm, text: string): Promise<ActionResult>;
}

export function isSignedActionUrl(url: string): boolean {
  try {
    const parsed = new URL(url, 'https://news.ycombinator.com');
    return parsed.searchParams.has('auth');
  } catch {
    return false;
  }
}

export function parseCommentFormFromDoc(doc: Document): CommentForm | null {
  const form = doc.querySelector<HTMLFormElement>('form[action="comment"], form[action="/comment"]');
  if (!form) return null;
  const parent = form.querySelector<HTMLInputElement>('input[name="parent"]')?.value ?? '';
  const goto = form.querySelector<HTMLInputElement>('input[name="goto"]')?.value ?? '';
  const hmac = form.querySelector<HTMLInputElement>('input[name="hmac"]')?.value ?? '';
  if (!parent || !hmac) return null;
  return {
    action: form.getAttribute('action') || 'comment',
    parent,
    goto,
    hmac,
  };
}

export function createLiveActionClient(
  fetchImpl: typeof fetch = (...args) => window.fetch(...args)
): ActionClient {
  return {
    async triggerUrl(url: string): Promise<ActionResult> {
      if (!isSignedActionUrl(url)) {
        return { ok: false, needsLogin: true, error: 'Sign in on Hacker News to perform this action.' };
      }
      try {
        const res = await fetchImpl(url, {
          method: 'GET',
          credentials: 'include',
          redirect: 'manual',
        });
        // HN returns 200 or 302 (opaqueredirect with redirect: 'manual') on success
        if (res.type === 'opaqueredirect' || (res.status >= 200 && res.status < 400)) {
          return { ok: true };
        }
        return { ok: false, error: `Request failed (${res.status})` };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
      }
    },

    async fetchReplyForm(replyUrl: string): Promise<CommentForm | null> {
      try {
        const res = await fetchImpl(replyUrl, {
          method: 'GET',
          credentials: 'include',
        });
        if (!res.ok) return null;
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return parseCommentFormFromDoc(doc);
      } catch {
        return null;
      }
    },

    async submitComment(form: CommentForm, text: string): Promise<ActionResult> {
      const trimmed = text.trim();
      if (!trimmed) {
        return { ok: false, error: 'Comment text cannot be empty.' };
      }
      try {
        const body = new URLSearchParams({
          parent: form.parent,
          goto: form.goto,
          hmac: form.hmac,
          text: trimmed,
        });
        const actionUrl = new URL(form.action, 'https://news.ycombinator.com').toString();
        const res = await fetchImpl(actionUrl, {
          method: 'POST',
          credentials: 'include',
          redirect: 'manual',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        });
        if (res.type === 'opaqueredirect' || (res.status >= 200 && res.status < 400)) {
          return { ok: true };
        }
        return { ok: false, error: `Comment failed (${res.status})` };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
      }
    },
  };
}
