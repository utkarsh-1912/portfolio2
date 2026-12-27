'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Search } from 'lucide-react';
import { ProjectModal, type ProjectModalData } from '@/components/ui/project-modal';
import { SectionHeading } from '@/components/ui/section-heading';
import { OPEN_PROJECT_EVENT } from '@/components/ui/command-palette';
import { RevealObserver } from '@/components/ui/reveal-observer';
import { closeToCover, openFromCover, withTransition } from '@/lib/view-transition';
import { cn } from '@/lib/utils';
import { ProjectCard, type ProjectCardData } from './project-card';

const TAG_FILTER_COUNT = 8;

export function ProjectsPageClient({ projects }: { projects: ProjectCardData[] }) {
    const [selected, setSelected] = useState<ProjectModalData | null>(null);
    const [search, setSearch] = useState('');
    const [activeTag, setActiveTag] = useState<string | null>(null);

    // Search opens a project here: by event on this page, by hash when coming from another one
    useEffect(() => {
        const show = (id: number) => {
            const project = projects.find((p) => p.id === id);
            if (!project) return;
            setSearch('');
            setActiveTag(null);
            setSelected(project);
        };
        const fromHash = /^#project-(\d+)$/.exec(window.location.hash);
        if (fromHash) {
            window.history.replaceState(null, '', window.location.pathname);
            show(Number(fromHash[1]));
        }
        const onOpen = (e: Event) => show((e as CustomEvent<number>).detail);
        window.addEventListener(OPEN_PROJECT_EVENT, onOpen);
        return () => window.removeEventListener(OPEN_PROJECT_EVENT, onOpen);
    }, [projects]);

    // Cards that stay glide to their new place
    const pickTag = (tag: string | null) => { void withTransition('vt-filter', () => setActiveTag(tag)); };

    // Most-used tags first
    const topTags = useMemo(() => {
        const counts: Record<string, number> = {};
        projects.forEach((p) => p.tags.forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
        return Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, TAG_FILTER_COUNT)
            .map(([tag]) => tag);
    }, [projects]);

    const q = search.trim().toLowerCase();
    const filtered = projects.filter((p) => {
        const matchSearch =
            !q ||
            p.title.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.tags.some((tag) => tag.toLowerCase().includes(q));
        return matchSearch && (!activeTag || p.tags.includes(activeTag));
    });

    const chip = (active: boolean) =>
        cn(
            'rounded-full border px-4 py-1.5 text-sm transition-colors max-md:h-11 max-md:shrink-0',
            active ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'
        );

    return (
        <div className="panels">
          <div className="panel page-head pb-14 md:pb-20 !pb-8"><div className="container">
            <SectionHeading
                as="h1"
                label="Projects"
                title="All work"
                intro={`${projects.length} projects, from side experiments to production apps.`}
            />


            {/* Filters */}
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap gap-2 max-md:-mx-4 max-md:flex-nowrap max-md:overflow-x-auto max-md:px-4 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden">
                    <button type="button" aria-pressed={!activeTag} onClick={() => pickTag(null)} className={chip(!activeTag)}>
                        All
                    </button>
                    {topTags.map((tag) => (
                        <button key={tag} type="button" aria-pressed={activeTag === tag} onClick={() => pickTag(activeTag === tag ? null : tag)} className={chip(activeTag === tag)}>
                            {tag}
                        </button>
                    ))}
                </div>
                <label className="relative block w-full md:w-72">
                    <span className="sr-only">Search projects</span>
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="search"
                        placeholder="Search projects"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-11 w-full rounded-full border border-border bg-transparent pl-11 pr-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground/50"
                    />
                </label>
            </div>

            <p className="eyebrow mt-8 max-md:mt-5" aria-live="polite">
                {filtered.length} result{filtered.length !== 1 ? 's' : ''}
                {activeTag ? ` · ${activeTag}` : ''}
            </p>
          </div></div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((project, idx) => (
                    <div key={project.id} data-reveal="up" data-glide style={{ '--i': idx % 3, '--glide': `card-${project.id}` } as React.CSSProperties} className="panel p-3 pb-5 max-sm:pb-2">
                        <ProjectCard project={project} onOpen={() => openFromCover(project.id, () => setSelected(project))} />
                    </div>
                ))}
                {/* Takes up whatever is left of the last row, so the grid never ends in a gap */}
                {filtered.length > 0 && (
                    <Link
                        href="/#contact"
                        data-track="cta_get_in_touch"
                        data-track-label="projects"
                        className={cn(
                            'panel group flex min-h-[14rem] flex-col justify-between gap-10 bg-primary p-6 text-primary-foreground sm:p-8',
                            filtered.length % 2 === 0 && 'sm:col-span-2',
                            ['lg:col-span-3', 'lg:col-span-2', 'lg:col-span-1'][filtered.length % 3]
                        )}
                    >
                        <ArrowUpRight className="h-8 w-8 self-end transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
                        <span className="display text-[clamp(2.25rem,4.5vw,4.5rem)]">Let&apos;s build the next one</span>
                    </Link>
                )}
            </div>

            {filtered.length === 0 && (
                <div className="panel py-24 text-center text-muted-foreground">
                    No projects match that filter.
                </div>
            )}

            <ProjectModal project={selected} onClose={() => closeToCover(selected?.id, () => setSelected(null))} projects={filtered} onSelect={setSelected} />
            <RevealObserver />
        </div>
    );
}
