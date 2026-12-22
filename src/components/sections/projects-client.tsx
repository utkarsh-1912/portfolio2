'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { ProjectModal, type ProjectModalData } from '@/components/ui/project-modal';
import { SectionHeading } from '@/components/ui/section-heading';
import { ProjectCard, type ProjectCardData } from './project-card';

export function ProjectsSectionClient({ lead, more, total }: { lead: ProjectCardData[]; more: ProjectCardData[]; total: number }) {
    const [selected, setSelected] = useState<ProjectModalData | null>(null);
    const [first, ...rest] = lead;

    return (
        <section id="projects" className="relative w-full py-20 md:py-28">
            <div className="container">
                <SectionHeading title="Selected work" className="mb-10 md:mb-14">
                    <Link href="/projects" className="group mt-5 inline-flex items-center gap-2 text-base font-medium">
                        <span className="link-draw">All {total} projects</span>
                        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                </SectionHeading>

                {first && (
                    <div data-reveal="up">
                        <ProjectCard project={first} variant="lead" onOpen={() => setSelected(first)} />
                    </div>
                )}

                {rest.length > 0 && (
                    <div className="mt-14 grid gap-x-8 gap-y-14 md:mt-20 md:grid-cols-2">
                        {rest.map((project, i) => (
                            <div key={project.id} data-reveal="up" style={{ '--i': i } as React.CSSProperties}>
                                <ProjectCard project={project} variant="half" onOpen={() => setSelected(project)} />
                            </div>
                        ))}
                    </div>
                )}

                {more.length > 0 && (
                    <div className="mt-16 md:mt-24">
                        <h3 className="font-headline text-2xl font-semibold tracking-tight">More builds</h3>
                        <ul className="mt-5 border-t border-border">
                            {more.map((project) => (
                                <li key={project.id} className="border-b border-border">
                                    <button
                                        type="button"
                                        onClick={() => setSelected(project)}
                                        className="group grid w-full gap-x-8 gap-y-1 py-5 text-left md:grid-cols-12 md:items-baseline"
                                    >
                                        <span className="flex items-center justify-between gap-4 font-headline text-xl font-semibold tracking-tight transition-colors group-hover:text-primary md:col-span-4">
                                            {project.title}
                                            <Plus aria-hidden="true" className="h-4 w-4 shrink-0 md:hidden" />
                                        </span>
                                        <span className="line-clamp-2 text-sm leading-relaxed text-muted-foreground md:col-span-5">{project.description}</span>
                                        <span className="hidden items-center justify-between gap-4 text-sm text-muted-foreground md:col-span-3 md:flex">
                                            {project.tags.slice(0, 3).join(', ')}
                                            <Plus aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground transition-transform duration-300 group-hover:rotate-90" />
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            <ProjectModal project={selected} onClose={() => setSelected(null)} projects={[...lead, ...more]} onSelect={setSelected} />
        </section>
    );
}
