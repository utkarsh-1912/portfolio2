import type { Metadata, Viewport } from 'next';
import { Inter, Inter_Tight, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import './exchange.css';
import './motion.css';
import { ExperienceProvider } from '@/components/exchange/experience-provider';
import { cn } from '@/lib/utils';
import { ThemeProvider } from '@/components/theme-provider';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { PageShell } from '@/components/layout/page-shell';
import { Toaster } from '@/components/ui/toaster';
import { TerminalUI } from '@/components/ui/terminal';
import { GoogleAnalytics } from '@next/third-parties/google';
import { PointerEffects } from '@/components/ui/pointer-effects';
import { IntroLoader } from '@/components/ui/intro-loader';
import { RouteProgress } from '@/components/ui/route-progress';
import { Suspense } from 'react';

import { getHero, getAbout, getProjects, getBlogs, getEducation, getSkills, getCertifications, getAllPages } from '@/db/queries';

import { SITE_URL, toArticleSummary } from '@/lib/site';
import { toProjectSummary } from '@/lib/projects';
import { JsonLd, personSchema } from '@/components/seo/json-ld';
import { CommandPalette } from '@/components/ui/command-palette';
import { SessionTape } from '@/components/ui/session-tape';
import { TrackClicks } from '@/components/ui/track-clicks';

// Downloaded at build time and served from this site; tailwind.config.ts uses the variables
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const interTight = Inter_Tight({ subsets: ['latin'], variable: '--font-inter-tight' });
// Only used for small labels, so it doesn't compete with the first paint
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono', preload: false });

const DESCRIPTION =
  'Utkarsh Gupta is a software engineer working on electronic trading systems, backend systems and agentic AI. Projects, writing and contact.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Utkarsh Gupta — Software Engineer',
    template: '%s — Utkarsh Gupta',
  },
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Utkristi',
    title: 'Utkarsh Gupta — Software Engineer',
    description: DESCRIPTION,
  },
  alternates: {
    types: { 'application/rss+xml': [{ url: '/feed.xml', title: 'Utkarsh Gupta — Writing' }] },
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Utkarsh Gupta — Software Engineer',
    description: DESCRIPTION,
    creator: '@Utkarsh191201',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e6e4ee' },
    { media: '(prefers-color-scheme: dark)', color: '#08060d' },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [hero, about, projects, blogs, education, skills, certifications, sitePages] = await Promise.all([
    getHero(), getAbout(), getProjects(), getBlogs(), getEducation(), getSkills(), getCertifications(), getAllPages()
  ]);
  // Published free-form pages (/now, /uses) get footer links
  const pageLinks = sitePages.filter((p) => p.status === 'active').map((p) => ({ name: p.title, href: `/${p.slug}` }));

  const terminalData = { hero, about, projects: projects.map(toProjectSummary), blogs: blogs.map(toArticleSummary), education, skills, certifications };
  return (
    <html lang="en" className={cn(inter.variable, interTight.variable, jetbrainsMono.variable)} suppressHydrationWarning>
      <body
        className={cn('min-h-screen bg-background font-body text-foreground antialiased')}
        suppressHydrationWarning={true}
      >
        {/* Don't render a <head> here. Netlify inserts a comment and line breaks into it, and React can't
            match its own head elements past that text, so it would rebuild the whole page on load (#418). */}
        {/* Before paint: flag JS (reveal animations hide content up front) and decide whether the
            first-visit intro loader shows (not seen this session, motion allowed, not the admin), and
            apply the theme (saved choice, else the OS setting) so there's no light/dark flash */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('utkristi-portfolio-theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.classList.add(t)}catch(e){}try{if(localStorage.getItem('utkristi-experience')==='exchange'&&location.pathname.indexOf('/admin')!==0&&location.pathname.indexOf('/login')!==0){d.dataset.experience='exchange'}}catch(e){}try{var p=location.pathname;if(!sessionStorage.getItem('utkristi-intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&p.indexOf('/admin')!==0&&p.indexOf('/login')!==0){d.classList.add('intro-active')}}catch(e){}})()` }} />
        <ThemeProvider storageKey="utkristi-portfolio-theme">
        <ExperienceProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-full focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:text-background"
          >
            Skip to content
          </a>
          <div className="relative flex min-h-dvh flex-col">
            <SiteHeader resumeUrl={hero?.resumeUrl} />
            <main id="main" className="flex-1"><PageShell>{children}</PageShell></main>
            <SiteFooter extraLinks={pageLinks} />
            <TerminalUI data={terminalData} />
          </div>
          <JsonLd data={personSchema(hero)} />
          <CommandPalette
            data={{
              projects: terminalData.projects,
              blogs: terminalData.blogs,
              pages: pageLinks,
              resumeUrl: hero?.resumeUrl,
              email: 'utkarshofficial1912@gmail.com',
            }}
          />
          <SessionTape />
          <TrackClicks />
          <Toaster />
          <div className="grain" aria-hidden="true" />
          <PointerEffects />
          <IntroLoader />
          {/* useSearchParams needs a Suspense boundary */}
          <Suspense fallback={null}>
            <RouteProgress />
          </Suspense>
        </ExperienceProvider>
        </ThemeProvider>
        {/* Only load Analytics when an ID is configured */}
        {process.env.NEXT_PUBLIC_GA_ID && <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />}
      </body>
    </html>
  );
}
