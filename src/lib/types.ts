export type RouteKind = 'stories' | 'item' | 'comments' | 'user' | 'passthrough';

import type { ThemeMode, ThemePresetId } from './themes';
export type { ThemeMode, ThemePresetId };
export type ResolvedTheme = ThemePresetId;
export type LayoutPreset = 'classic' | 'modern';

export interface ReaderSettings {
  enabled: boolean;
  theme: ThemeMode;
  layout: LayoutPreset;
}

export interface VisitedEntry {
  visitedAt: number;
  lastCommentCount: number | null;
  visitedArticle: boolean;
  visitedComments: boolean;
}

export type VisitedMap = Record<string, VisitedEntry>;

export interface NavLink {
  label: string;
  href: string;
  active: boolean;
}

export interface NavModel {
  title: string;
  homeHref: string;
  links: NavLink[];
  username: string | null;
  karma: number | null;
  logoutUrl: string | null;
  loginUrl: string | null;
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface StoryItem {
  id: string;
  rank: number | null;
  title: string;
  url: string;
  domain: string | null;
  domainUrl: string | null;
  points: number | null;
  author: string | null;
  authorUrl: string | null;
  isNewUser: boolean;
  ageText: string | null;
  ageIso: string | null;
  itemUrl: string;
  commentCount: number | null;
  commentLabel: string | null;
  upvoteUrl: string | null;
  unvoteUrl: string | null;
  isUpvoted: boolean;
  hideUrl: string | null;
  faveUrl: string | null;
  isFavorited: boolean;
  flagUrl: string | null;
  pastUrl: string | null;
  isJob: boolean;
  isDead: boolean;
}

export interface CommentForm {
  action: string;
  parent: string;
  goto: string;
  hmac: string;
}

export interface CommentNode {
  id: string;
  author: string | null;
  authorUrl: string | null;
  isOp: boolean;
  isNewUser: boolean;
  ageText: string | null;
  ageIso: string | null;
  itemUrl: string;
  textHtml: string;
  colorClass: string;
  indent: number;
  isDead: boolean;
  isFlagged: boolean;
  isCollapsed: boolean;
  upvoteUrl: string | null;
  unvoteUrl: string | null;
  downvoteUrl: string | null;
  isUpvoted: boolean;
  faveUrl: string | null;
  isFavorited: boolean;
  flagUrl: string | null;
  replyUrl: string | null;
  children: CommentNode[];
}

export interface StoryListPage {
  kind: 'stories';
  nav: NavModel;
  pageTitle: string;
  stories: StoryItem[];
  moreUrl: string | null;
  noticeHtml: string | null;
  bannerHtml: string | null;
  footerLinks: FooterLink[];
}

export interface ItemPage {
  kind: 'item';
  nav: NavModel;
  pageTitle: string;
  story: StoryItem | null;
  textHtml: string | null;
  commentForm: CommentForm | null;
  comments: CommentNode[];
  moreUrl: string | null;
  isCommentItem: boolean;
  parentUrl: string | null;
  contextUrl: string | null;
  onStoryTitle: string | null;
  onStoryUrl: string | null;
  footerLinks: FooterLink[];
}

export interface CommentStreamItem {
  id: string;
  author: string | null;
  authorUrl: string | null;
  isNewUser: boolean;
  ageText: string | null;
  ageIso: string | null;
  itemUrl: string;
  parentUrl: string | null;
  contextUrl: string | null;
  onStoryTitle: string | null;
  onStoryUrl: string | null;
  textHtml: string;
  colorClass: string;
  isDead: boolean;
  upvoteUrl: string | null;
  unvoteUrl: string | null;
  isUpvoted: boolean;
}

export interface CommentStreamPage {
  kind: 'comments';
  nav: NavModel;
  pageTitle: string;
  items: CommentStreamItem[];
  moreUrl: string | null;
  footerLinks: FooterLink[];
}

export interface UserProfilePage {
  kind: 'user';
  nav: NavModel;
  pageTitle: string;
  username: string;
  createdText: string | null;
  createdUrl: string | null;
  karma: number | null;
  aboutHtml: string | null;
  links: FooterLink[];
  footerLinks: FooterLink[];
}

export type ParsedPage =
  | StoryListPage
  | ItemPage
  | CommentStreamPage
  | UserProfilePage;
