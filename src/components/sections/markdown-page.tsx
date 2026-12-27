import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPage } from '@/db/queries';
import { isAdmin } from '@/lib/auth-server';
import { Markdown } from '@/components/ui/markdown';
import { MermaidDiagram } from '@/components/ui/mermaid-diagram';
import { SectionHeading } from '@/components/ui/section-heading';
import { RevealObserver } from '@/components/ui/reveal-observer';

/** Loads a free-form page; drafts are visible only to a logged-in admin previewing it. */
async function load(slug: string, preview?: string) {
    const includeDrafts = preview === '1' && (await isAdmin());
    return { page: await getPage(slug, { includeDrafts }), includeDrafts };
}

export async function markdownPageMetadata(slug: string, preview?: string): Promise<Metadata> {
    const { page } = await load(slug, preview);
    if (!page) return { title: 'Not found' };
    return { title: page.title, description: page.intro ?? undefined, alternates: { canonical: `/${slug}` } };
}

/** Shared layout for /now and /uses. */
export async function MarkdownPage({ slug, preview }: { slug: string; preview?: string }) {
    const { page, includeDrafts } = await load(slug, preview);
    if (!page) notFound();

    const updated = page.updatedAt
        ? new Date(page.updatedAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
        : null;

    return (
        <div className="panels">
          <div className="panel page-head pb-14 md:pb-20"><div className="container">
            {includeDrafts && page.status !== 'active' && (
                <div className="mx-auto mb-8 w-fit rounded-full bg-foreground px-4 py-1.5 text-xs text-background">Preview · this page is a draft</div>
            )}
            <SectionHeading as="h1" label={updated ? `Updated ${updated}` : page.title} title={page.title} intro={page.intro ?? undefined} className="mb-0 md:mb-0" />
          </div></div>
          <div className="panel py-14 md:py-20"><div className="container max-w-4xl">
            {page.content ? (
                <div data-reveal="up">
                    <Markdown diagram={MermaidDiagram}>{page.content}</Markdown>
                </div>
            ) : (
                <p className="text-muted-foreground">Nothing here yet.</p>
            )}
          </div></div>
            <RevealObserver />
        </div>
    );
}
