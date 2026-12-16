import type { UserProfilePage } from '@/lib/types';

interface UserViewProps {
  page: UserProfilePage;
}

export function UserView({ page }: UserViewProps) {
  return (
    <main class="px-4 py-4" data-testid="user-view">
      <dl
        class="grid max-w-[700px] grid-cols-[80px_1fr] gap-x-3 gap-y-2"
        style={{ fontSize: 'var(--hn-size-body)' }}
      >
        <dt style={{ color: 'var(--hn-text-muted)' }}>user:</dt>
        <dd class="font-medium">{page.username}</dd>

        {page.createdText && (
          <>
            <dt style={{ color: 'var(--hn-text-muted)' }}>created:</dt>
            <dd>
              {page.createdUrl ? (
                <a href={page.createdUrl} class="hnr-story-link">
                  {page.createdText}
                </a>
              ) : (
                page.createdText
              )}
            </dd>
          </>
        )}

        {page.karma !== null && (
          <>
            <dt style={{ color: 'var(--hn-text-muted)' }}>karma:</dt>
            <dd class="tabular-nums">{page.karma}</dd>
          </>
        )}

        {page.aboutHtml && (
          <>
            <dt style={{ color: 'var(--hn-text-muted)' }}>about:</dt>
            <dd
              class="hnr-prose"
              dangerouslySetInnerHTML={{ __html: page.aboutHtml }}
            />
          </>
        )}

        {page.links.length > 0 && (
          <>
            <dt />
            <dd class="mt-2 flex flex-col gap-1">
              {page.links.map((link) => (
                <a key={link.href} href={link.href} class="hnr-story-link underline">
                  {link.label}
                </a>
              ))}
            </dd>
          </>
        )}
      </dl>
    </main>
  );
}
