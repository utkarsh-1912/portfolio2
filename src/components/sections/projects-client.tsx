'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { ProjectModal, type ProjectModalData } from '@/components/ui/project-modal';
import { SectionHeading } from '@/components/ui/section-heading';
import { resolveImage, skipOptimization } from '@/lib/images';
import { closeToCover, openFromCover } from '@/lib/view-transition';
import { cn } from '@/lib/utils';
import { ProjectCard, type ProjectCardData } from './project-card';
import { ProjectPlaceholder } from './project-placeholder';

export function ProjectsSectionClient({ lead, more, total }: { lead: ProjectCardData[]; more: ProjectCardData[]; total: number }) {
    const [selected, setSelected] = useState<ProjectModalData | null>(null);
    const [active, setActive] = useState(0);
    const stack = useRef<HTMLOListElement>(null);
    const open = (project: ProjectCardData) => openFromCover(project.id, () => setSelected(project));

    // Tabbing back to a card that later ones have covered: scroll to where it was on top
    const uncover = (e: React.FocusEvent, i: number) => {
        const list = stack.current;
        if (!list || !(e.target as HTMLElement).matches(':focus-visible') || getComputedStyle(list.children[0]).position !== 'sticky') return;
        const top = list.getBoundingClientRect().top + scrollY;
        window.scrollTo({ top: top + (list.offsetHeight / lead.length) * i });
    };

    return (
        <section id="projects" className="panels">
            <div className="panel py-14 max-md:pb-6 max-md:pt-12 md:py-20">
                <div className="container">
                    <SectionHeading title="Selected work" className="mb-0 md:mb-0" intro={
                        <Link href="/projects" className="group inline-flex items-center gap-2 text-base font-medium text-foreground max-md:min-h-11 md:float-right">
                            <span className="link-draw">All {total} projects</span>
                            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </Link>
                    } />
                </div>
            </div>

            {/* Full-height cards that slide over one another; see .stack in globals.css */}
            <ol ref={stack} className="stack panels snap-row" style={{ '--n': lead.length } as React.CSSProperties}>
                {lead.map((project, i) => (
                    <li key={project.id} className="stack-item" style={{ '--s': i } as React.CSSProperties} onFocus={(e) => uncover(e, i)}>
                        <div className="stack-card panel h-full">
                            <ProjectCard project={project} variant="lead" onOpen={() => open(project)} />
                        </div>
                    </li>
                ))}
            </ol>

            {more.length > 0 && (
                <div className="panel py-14 max-md:py-8 md:py-20">
                    <div className="container">
                        <h3 className="text-lg font-medium text-muted-foreground">More builds</h3>
                        {/* One row is always open, so moving between rows never changes the page height */}
                        <ul className="mt-4">
                            {more.map((project, i) => {
                                const img = resolveImage(project.imageUrl);
                                const on = i === active;
                                return (
                                    <li key={project.id} data-reveal="up" className="border-b border-border">
                                        <button
                                            type="button"
                                            onClick={() => open(project)}
                                            onPointerEnter={() => setActive(i)}
                                            onFocus={() => setActive(i)}
                                            className="group block w-full py-5 text-left max-md:py-4"
                                        >
                                            <span className="flex items-center justify-between gap-4">
                                                <span className={cn('font-headline text-2xl font-medium tracking-[-0.035em] transition-[color,transform] duration-500 md:text-5xl', on ? 'md:translate-x-2 md:text-foreground' : 'md:text-muted-foreground')}>
                                                    {project.title}
                                                </span>
                                                <Plus aria-hidden="true" className={cn('h-5 w-5 shrink-0 transition-transform duration-500', on && 'md:rotate-90 md:text-primary')} />
                                            </span>
                                            <span className={cn('expand', on && 'md:[--open:1fr]')}>
                                                <span className="block overflow-hidden">
                                                    <span className="mt-2 flex items-end justify-between gap-10 md:mt-5 md:pl-2">
                                                        <span className="max-w-xl">
                                                            <span className="line-clamp-1 text-sm leading-relaxed text-muted-foreground md:line-clamp-3 md:text-base">{project.description}</span>
                                                            <span className="mt-3 hidden text-sm text-foreground/80 md:block">{project.tags.slice(0, 4).join(', ')}</span>
                                                        </span>
                                                        <span data-cover={project.id} className="relative hidden aspect-[16/10] w-64 shrink-0 overflow-hidden rounded-2xl bg-muted md:block">
                                                            {img
                                                                ? <Image src={img} alt="" fill sizes="256px" unoptimized={skipOptimization(img)} className="object-cover object-left-top" />
                                                                : <ProjectPlaceholder title={project.title} />}
                                                        </span>
                                                    </span>
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
            )}

            <ProjectModal project={selected} onClose={() => closeToCover(selected?.id, () => setSelected(null))} projects={[...lead, ...more]} onSelect={setSelected} />
        </section>
    );
}
