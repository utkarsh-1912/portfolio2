import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { getBlogs } from '@/db/queries';
import { SectionHeading } from '@/components/ui/section-heading';
import { articleHref, toArticleSummary } from '@/lib/site';
import { formatDate } from './post-card';

/** Latest writing as a plain list; the covers live on /blog. */
export async function BlogSection() {
  const posts = (await getBlogs()).slice(0, 4).map(toArticleSummary);
  if (posts.length === 0) return null;

  return (
    <section id="blog" className="relative w-full border-t border-border py-20 md:py-28">
      <div className="container">
        <SectionHeading title="Writing" className="mb-8 md:mb-10">
          <Link href="/blog" className="group mt-5 inline-flex items-center gap-2 text-base font-medium">
            <span className="link-draw">All articles</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </SectionHeading>

        <ul className="border-t border-border">
          {posts.map((post) => {
            const href = articleHref(post);
            const external = !href.startsWith('/');
            const Arrow = external ? ArrowUpRight : ArrowRight;
            return (
              <li key={post.id} data-reveal="up" className="border-b border-border">
                <a
                  href={href}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="group grid gap-x-8 gap-y-2 py-6 md:grid-cols-12 md:items-baseline"
                >
                  <h3 className="flex items-baseline justify-between gap-4 font-headline text-xl font-semibold tracking-tight transition-colors group-hover:text-primary md:col-span-5 md:text-2xl">
                    {post.title}
                    <Arrow className="h-4 w-4 shrink-0 md:hidden" aria-hidden="true" />
                  </h3>
                  <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground md:col-span-5 md:text-base">{post.description}</p>
                  <span className="flex items-center justify-between gap-4 text-sm text-muted-foreground md:col-span-2 md:justify-end">
                    {formatDate(post.publishedAt)}
                    <Arrow className="hidden h-4 w-4 shrink-0 text-foreground md:block" aria-hidden="true" />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
