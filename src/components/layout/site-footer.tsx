'use client';

import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { SessionSummary } from '@/components/ui/session-tape';
import { FitText } from '@/components/ui/fit-text';
import { SplitText } from '@/components/ui/split-text';

const NAV = [
  { name: 'Home', href: '/' },
  { name: 'About', href: '/about' },
  { name: 'Projects', href: '/projects' },
  { name: 'Writing', href: '/blog' },
  { name: 'Contact', href: '/#contact' },
];

const SOCIAL = [
  { name: 'GitHub', href: 'https://github.com/utkarsh-1912' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/utkarsh-gupta-3a374119a/' },
  { name: 'X', href: 'https://x.com/Utkarsh191201' },
];

export function SiteFooter({ extraLinks = [] }: { extraLinks?: { name: string; href: string }[] }) {
  const pathname = usePathname();

  if (pathname.startsWith('/admin') || pathname.startsWith('/login')) {
    return null;
  }

  return (
    <footer className="p-1.5 pt-0">
     <div className="panel band">
      <div className="container grid gap-12 py-14 max-md:grid-cols-2 max-md:gap-6 max-md:py-10 md:grid-cols-12">
        <div className="max-md:col-span-2 md:col-span-6">
          {/* The home page already ends with the contact section */}
          <div className="font-headline text-3xl font-semibold tracking-tight md:text-4xl">
            {pathname === '/' ? <SessionSummary /> : (
              <>
                Have an idea?{' '}
                <Link href="/#contact" className="text-primary underline decoration-2 underline-offset-8 transition-colors hover:text-foreground">
                  Let&apos;s talk.
                </Link>
              </>
            )}
          </div>
        </div>

        <nav className="md:col-span-3" aria-label="Footer">
          <p className="eyebrow">Index</p>
          <ul className="mt-4 space-y-2 max-md:mt-1 max-md:space-y-0">
            {[...NAV, ...extraLinks].map((item) => (
              <li key={item.name}>
                <Link href={item.href} className="link-draw text-foreground/80 max-md:inline-flex max-md:min-h-11 max-md:min-w-11 max-md:items-center transition-colors hover:text-foreground">
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <p className="eyebrow">Social</p>
          <ul className="mt-4 space-y-2 max-md:mt-1 max-md:space-y-0">
            {SOCIAL.map((item) => (
              <li key={item.name}>
                <a href={item.href} target="_blank" rel="noreferrer" className="link-draw text-foreground/80 max-md:inline-flex max-md:min-h-11 max-md:min-w-11 max-md:items-center transition-colors hover:text-foreground">
                  {item.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div aria-hidden="true" data-wave className="container">
        <FitText className="display select-none leading-[0.8]"><SplitText text="Utkarsh Gupta" decorative /></FitText>
      </div>

      {/* The space at the side (below, on phones) keeps this row clear of the floating buttons or bar */}
      <div className="container mt-6 flex flex-col items-start justify-between gap-4 border-t border-border py-6 font-mono max-md:flex-row max-md:items-center max-md:pb-24 md:pr-20 text-[11px] uppercase tracking-widest text-muted-foreground sm:flex-row sm:items-center">
        <span>© {new Date().getFullYear()} Utkarsh Gupta</span>
        <span className="hidden md:inline">Built with Next.js · Press Ctrl + ` for the terminal</span>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="inline-flex items-center gap-1.5 max-md:min-h-11 transition-colors hover:text-foreground"
        >
          Back to top <ArrowUp className="h-3 w-3" />
        </button>
      </div>
     </div>
    </footer>
  );
}
