import type { RefObject } from 'preact';
import type { FooterLink } from '@/lib/types';

interface FooterProps {
  links: FooterLink[];
  bannerHtml?: string | null;
  searchInputRef?: RefObject<HTMLInputElement | null>;
}

export function Footer({ links, bannerHtml, searchInputRef }: FooterProps) {
  return (
    <footer class="mt-4 pb-5">
      <div class="h-[2px] w-full" style={{ backgroundColor: 'var(--hn-accent)' }} />
      <div class="mt-3 flex flex-col items-center gap-2.5 px-3 text-center">
        {bannerHtml && (
          <div
            class="text-[12px]"
            style={{ color: 'var(--hn-text)' }}
            dangerouslySetInnerHTML={{ __html: bannerHtml }}
          />
        )}

        {links.length > 0 && (
          <div
            class="flex flex-wrap justify-center gap-x-1 gap-y-0.5 text-[11px]"
            style={{ color: 'var(--hn-text-muted)' }}
          >
            {links.map((link, idx) => (
              <span key={link.href + link.label} class="inline-flex items-center">
                {idx > 0 && <span class="mx-1 select-none">|</span>}
                <a href={link.href} class="hnr-muted-link" style={{ color: 'var(--hn-text)' }}>
                  {link.label}
                </a>
              </span>
            ))}
          </div>
        )}

        <form
          method="get"
          action="https://hn.algolia.com/"
          class="flex items-center gap-1.5 text-[12px]"
          style={{ color: 'var(--hn-text-muted)' }}
        >
          <label htmlFor="hnr-search">Search:</label>
          <input
            id="hnr-search"
            ref={searchInputRef}
            type="text"
            name="q"
            size={18}
            autoComplete="off"
            spellcheck={false}
            class="hnr-search-input border px-2 py-0.5 text-[12px] outline-none focus:ring-1"
            style={{
              backgroundColor: 'var(--hn-bg-input)',
              borderColor: 'var(--hn-input-border)',
              color: 'var(--hn-text)',
              borderRadius: 'var(--hn-radius)',
            }}
          />
        </form>
      </div>
    </footer>
  );
}
