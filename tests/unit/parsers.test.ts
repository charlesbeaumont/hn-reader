import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildCommentTree,
  parseCommentStream,
  parseItemPage,
  parsePage,
  parseStoryList,
  parseUserProfile,
} from '@/lib/parsers';
import type { CommentNode } from '@/lib/types';

const FIXTURES_DIR = path.resolve(__dirname, '../../fixtures');

function loadFixtureDoc(filename: string): Document {
  const html = fs.readFileSync(path.join(FIXTURES_DIR, filename), 'utf8');
  return new DOMParser().parseFromString(html, 'text/html');
}

function countTreeNodes(nodes: CommentNode[]): number {
  let count = 0;
  for (const node of nodes) {
    count += 1 + countTreeNodes(node.children);
  }
  return count;
}

describe('real HN fixtures', () => {
  it('parses frontpage.html', () => {
    const doc = loadFixtureDoc('frontpage.html');
    const url = new URL('https://news.ycombinator.com/');
    const page = parseStoryList(doc, url);

    expect(page.kind).toBe('stories');
    expect(page.nav.title).toBe('Hacker News');
    expect(page.nav.links.length).toBeGreaterThanOrEqual(6);
    expect(page.nav.username).toBeNull();
    expect(page.nav.loginUrl).toContain('login');

    expect(page.stories.length).toBe(30);
    const first = page.stories[0]!;
    expect(first.rank).toBe(1);
    expect(first.id).toMatch(/^\d+$/);
    expect(first.title.length).toBeGreaterThan(0);
    expect(first.url).toMatch(/^https?:\/\//);
    expect(first.itemUrl).toContain('/item?id=');
    expect(first.points).toBeTypeOf('number');
    expect(first.author).toBeTruthy();
    expect(first.ageText).toBeTruthy();
    expect(first.upvoteUrl).toContain('vote?id=');

    expect(page.moreUrl).toBe('https://news.ycombinator.com/?p=2');
    expect(page.footerLinks.length).toBeGreaterThanOrEqual(5);
  });

  it('parses item-deep-thread.html into a nested comment tree', () => {
    const doc = loadFixtureDoc('item-deep-thread.html');
    const url = new URL('https://news.ycombinator.com/item?id=50906571');
    const page = parseItemPage(doc, url);

    expect(page.kind).toBe('item');
    expect(page.story).not.toBeNull();
    expect(page.story?.title.length).toBeGreaterThan(0);
    expect(page.comments.length).toBeGreaterThan(5);

    const flatCount = doc.querySelectorAll('table.comment-tree tr.athing.comtr').length;
    expect(countTreeNodes(page.comments)).toBe(flatCount);

    // Ensure nested replies actually exist
    const hasNested = page.comments.some((c) => c.children.length > 0);
    expect(hasNested).toBe(true);
  });

  it('parses item-ask.html including self-post HTML', () => {
    const doc = loadFixtureDoc('item-ask.html');
    const url = new URL('https://news.ycombinator.com/item?id=50872798');
    const page = parseItemPage(doc, url);

    expect(page.story?.title).toContain('Ask HN');
    expect(page.textHtml).toBeTruthy();
    expect(page.comments.length).toBeGreaterThan(5);
  });

  it('parses item-logged-in.html with auth tokens and comment form', () => {
    const doc = loadFixtureDoc('item-logged-in.html');
    const url = new URL('https://news.ycombinator.com/item?id=50872798');
    const page = parseItemPage(doc, url);

    expect(page.nav.username).toBe('testreader');
    expect(page.nav.karma).toBe(1337);
    expect(page.nav.logoutUrl).toContain('logout?auth=fakeauth');

    expect(page.story?.upvoteUrl).toContain('auth=fakeauth');
    expect(page.story?.hideUrl).toContain('hide?id=');
    expect(page.story?.faveUrl).toContain('fave?id=');

    expect(page.commentForm).not.toBeNull();
    expect(page.commentForm?.hmac).toBe('fakehmac00000000000000000000000000000001');
    expect(page.commentForm?.parent).toBe('50872798');
  });

  it('parses comments.html stream', () => {
    const doc = loadFixtureDoc('comments.html');
    const url = new URL('https://news.ycombinator.com/newcomments');
    const page = parseCommentStream(doc, url);

    expect(page.kind).toBe('comments');
    expect(page.nav.links.some((l) => l.label === 'comments' && l.active)).toBe(true);
    expect(page.items.length).toBeGreaterThan(10);
    const first = page.items[0]!;
    expect(first.author).toBeTruthy();
    expect(first.textHtml.length).toBeGreaterThan(0);
    expect(first.onStoryTitle).toBeTruthy();
    expect(first.onStoryUrl).toContain('/item?id=');
  });

  it('parses user.html profile', () => {
    const doc = loadFixtureDoc('user.html');
    const url = new URL('https://news.ycombinator.com/user?id=dang');
    const page = parseUserProfile(doc, url);

    expect(page.kind).toBe('user');
    expect(page.username).toBe('dang');
    expect(page.karma).toBeTypeOf('number');
    expect(page.createdText).toContain('2007');
    expect(page.aboutHtml).toContain('Conflict');
    expect(page.links.map((l) => l.label)).toEqual(
      expect.arrayContaining(['submissions', 'comments', 'favorites'])
    );
  });

  it('returns null from parsePage for passthrough URLs', () => {
    const doc = loadFixtureDoc('frontpage.html');
    expect(parsePage(doc, 'https://news.ycombinator.com/login')).toBeNull();
  });
});

describe('synthetic edge cases', () => {
  it('detects job posts, new users, upvoted items, and missing morelink', () => {
    const html = `
      <html><head><title>HN</title></head><body>
      <table id="hnmain">
        <tr><td><span class="pagetop"><b class="hnname"><a href="news">Hacker News</a></b></span></td>
            <td><span class="pagetop"><a id="me" href="user?id=alice">alice</a> (42) | <a id="logout" href="logout?auth=abc">logout</a></span></td></tr>
        <tr id="bigbox"><td><table>
          <tr class="athing submission" id="101">
            <td class="title"><span class="rank">1.</span></td>
            <td class="votelinks"></td>
            <td class="title"><span class="titleline"><a href="https://acme.test/jobs">Acme (YC S25) Is Hiring</a><span class="sitebit"> (<a href="from?site=acme.test"><span class="sitestr">acme.test</span></a>)</span></span></td>
          </tr>
          <tr><td colspan="2"></td><td class="subtext"><span class="age"><a href="item?id=101">3 hours ago</a></span></td></tr>
          <tr class="athing submission" id="102">
            <td class="title"><span class="rank">2.</span></td>
            <td class="votelinks"><a id="up_102" class="nosee" href="vote?id=102&how=up&auth=xyz"><div class="votearrow"></div></a></td>
            <td class="title"><span class="titleline"><a href="item?id=102">Show HN: New Tool</a></span></td>
          </tr>
          <tr><td colspan="2"></td><td class="subtext"><span class="subline">
            <span class="score">12 points</span> by <a href="user?id=newbie" class="hnuser"><font color="#3c963c">newbie</font></a>
            <span class="age"><a href="item?id=102">10 minutes ago</a></span>
            <span id="unv_102"> | <a id="un_102" href="vote?id=102&how=un&auth=xyz">unvote</a></span> |
            <a href="item?id=102">discuss</a>
          </span></td></tr>
        </table></td></tr>
      </table></body></html>
    `;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const page = parseStoryList(doc, new URL('https://news.ycombinator.com/'));

    expect(page.moreUrl).toBeNull();
    expect(page.stories).toHaveLength(2);

    const job = page.stories[0]!;
    expect(job.isJob).toBe(true);
    expect(job.points).toBeNull();
    expect(job.author).toBeNull();
    expect(job.commentCount).toBeNull();

    const show = page.stories[1]!;
    expect(show.isJob).toBe(false);
    expect(show.isNewUser).toBe(true);
    expect(show.isUpvoted).toBe(true);
    expect(show.unvoteUrl).toContain('how=un');
    expect(show.commentCount).toBe(0);
    expect(show.commentLabel).toBe('discuss');
  });

  it('parses OP badge, dead/flagged/collapsed comments, and malformed indent jumps', () => {
    const html = `
      <html><head><title>Story | HN</title></head><body>
      <table id="hnmain">
        <tr id="bigbox"><td>
          <table class="fatitem">
            <tr class="athing" id="200"><td class="title"><span class="titleline"><a href="item?id=200">Test Story</a></span></td></tr>
            <tr><td colspan="2"></td><td class="subtext"><span class="score">10 points</span> by <a href="user?id=opuser" class="hnuser">opuser</a> <span class="age"><a href="item?id=200">1 hour ago</a></span></td></tr>
          </table>
          <table class="comment-tree">
            <tr class="athing comtr" id="201"><td><table><tr>
              <td class="ind" indent="0"></td>
              <td class="default"><span class="comhead"><a href="user?id=opuser" class="hnuser">opuser</a> <span class="age"><a href="item?id=201">50 minutes ago</a></span></span>
              <div class="comment"><div class="commtext c00">OP comment</div></div></td>
            </tr></table></td></tr>
            <tr class="athing comtr coll" id="202"><td><table><tr>
              <td class="ind" indent="2"></td>
              <td class="default"><span class="comhead"><a href="user?id=bad" class="hnuser">bad</a> [dead] <span class="age"><a href="item?id=202">40 minutes ago</a></span></span>
              <div class="comment"><div class="commtext c88">[dead]</div></div></td>
            </tr></table></td></tr>
            <tr class="athing comtr" id="203"><td><table><tr>
              <td class="ind" indent="1"></td>
              <td class="default"><span class="comhead"><a href="user?id=mod" class="hnuser"><font color="#3c963c">mod</font></a> [flagged] <span class="age"><a href="item?id=203">30 minutes ago</a></span></span>
              <div class="comment"><div class="commtext c5a">[flagged]</div></div></td>
            </tr></table></td></tr>
          </table>
        </td></tr>
      </table></body></html>
    `;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const page = parseItemPage(doc, new URL('https://news.ycombinator.com/item?id=200'));

    expect(page.comments).toHaveLength(1);
    const root = page.comments[0]!;
    expect(root.isOp).toBe(true);
    expect(root.children).toHaveLength(2);
    expect(root.children[0]!.isDead).toBe(true);
    expect(root.children[0]!.isCollapsed).toBe(true);
    expect(root.children[0]!.colorClass).toBe('c88');
    expect(root.children[1]!.isFlagged).toBe(true);
    expect(root.children[1]!.isNewUser).toBe(true);
  });

  it('handles buildCommentTree with orphan top indent', () => {
    const makeNode = (id: string, indent: number): CommentNode => ({
      id,
      author: 'u',
      authorUrl: null,
      isOp: false,
      isNewUser: false,
      ageText: '1m',
      ageIso: null,
      itemUrl: '',
      textHtml: id,
      colorClass: 'c00',
      indent,
      isDead: false,
      isFlagged: false,
      isCollapsed: false,
      upvoteUrl: null,
      unvoteUrl: null,
      downvoteUrl: null,
      isUpvoted: false,
      faveUrl: null,
      isFavorited: false,
      flagUrl: null,
      replyUrl: null,
      children: [],
    });
    const tree = buildCommentTree([makeNode('a', 2), makeNode('b', 3), makeNode('c', 0)]);
    expect(tree.map((n) => n.id)).toEqual(['a', 'c']);
    expect(tree[0]!.children.map((n) => n.id)).toEqual(['b']);
  });
});
