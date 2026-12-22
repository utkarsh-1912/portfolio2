'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { SectionHeading } from '@/components/ui/section-heading';
import { RevealObserver } from '@/components/ui/reveal-observer';
import { cn } from '@/lib/utils';
import { PostCard, type PostCardData } from './post-card';

export function BlogPageClient({ posts }: { posts: PostCardData[] }) {
    const [search, setSearch] = useState('');

    const q = search.trim().toLowerCase();
    const filtered = posts.filter(
        (p) => !q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
    const [featured, ...rest] = filtered;

    return (
        <div className="panels">
          <div className="panel page-head pb-14 md:pb-20 !pb-10"><div className="container">
            <SectionHeading
                as="h1"
                label="Writing"
                title="Notes & articles"
                intro="Thoughts on web development, engineering and technology."
            />

            <label className="relative block w-full md:w-72">
                <span className="sr-only">Search articles</span>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                    type="search"
                    placeholder="Search articles"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-11 w-full rounded-full border border-border bg-transparent pl-11 pr-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground/50"
                />
            </label>
          </div></div>

            {featured && (
                <div data-reveal="up" className="panel p-3 sm:p-4">
                    <PostCard post={featured} split />
                </div>
            )}

            {rest.length > 0 && (
                <div className={cn('grid grid-cols-1 gap-1.5 sm:grid-cols-2', rest.length % 3 === 0 && 'lg:grid-cols-3')}>
                    {rest.map((post, i) => (
                        <div key={post.id} data-reveal="up" style={{ '--i': i % 3 } as React.CSSProperties} className="panel p-3 pb-6">
                            <PostCard post={post} />
                        </div>
                    ))}
                </div>
            )}

            {filtered.length === 0 && (
                <div className="panel py-24 text-center text-muted-foreground">
                    No articles match your search.
                </div>
            )}

            <RevealObserver />
        </div>
    );
}
