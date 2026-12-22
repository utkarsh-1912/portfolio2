'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Images, Star } from 'lucide-react';
import { resolveImage, hasLink, skipOptimization, projectSlides } from '@/lib/images';
import { cn } from '@/lib/utils';
import { ProjectPlaceholder } from './project-placeholder';

export type ProjectCardData = {
    id: number;
    title: string;
    description: string;
    tags: string[];
    imageUrl?: string | null;
    gallery?: { url: string; caption?: string | null }[] | null;
    liveUrl?: string | null;
    githubUrl?: string | null;
    slug?: string | null;
    githubStats?: { stargazers_count: number; forks_count: number; language?: string | null } | null;
};

type Variant = 'grid' | 'half' | 'lead';

const SIZES: Record<Variant, string> = {
    grid: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    half: '(min-width: 768px) 50vw, 100vw',
    lead: '(min-width: 1024px) 66vw, 100vw',
};

/**
 * Project card. `grid` is the /projects archive; `half` and `lead` are the larger home page
 * versions (`lead` sets the text beside a two-thirds-width image on wide screens).
 */
export function ProjectCard({ project, variant = 'grid', onOpen }: { project: ProjectCardData; variant?: Variant; onOpen: () => void }) {
    const img = resolveImage(project.imageUrl);
    const extra = projectSlides(project).length - 1;
    const stars = project.githubStats?.stargazers_count ?? 0;
    const lead = variant === 'lead';

    return (
        <article className={cn('group flex h-full flex-col', lead && 'lg:grid lg:grid-cols-12 lg:items-end lg:gap-10')}>
            {/* Visuals are plain decoration; an invisible full-size button on top is the control,
                so its accessible name ("Open details for …") matches what it contains */}
            <div data-spotlight className={cn('relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-muted', lead && 'lg:col-span-8')}>
                {img ? (
                    <Image
                        src={img}
                        alt=""
                        fill
                        sizes={SIZES[variant]}
                        unoptimized={skipOptimization(img)}
                        className="object-cover object-left-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                    />
                ) : (
                    <ProjectPlaceholder title={project.title} />
                )}
                {extra > 0 && (
                    <span aria-hidden="true" className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-xs text-foreground">
                        <Images className="h-3 w-3" /> +{extra}
                    </span>
                )}
                <button type="button" onClick={onOpen} data-cursor="View" className="absolute inset-0 z-[2] rounded-2xl">
                    <span className="sr-only">Open details for {project.title}</span>
                </button>
            </div>

            <div className={cn('mt-5 flex flex-1 flex-col', lead && 'lg:col-span-4 lg:mt-0')}>
                <div className="flex items-start justify-between gap-4">
                    <h3
                        className={cn(
                            'font-headline font-semibold tracking-tight text-foreground',
                            variant === 'grid' && 'text-xl',
                            variant === 'half' && 'text-2xl md:text-3xl',
                            lead && 'text-3xl md:text-5xl'
                        )}
                    >
                        {project.title}
                    </h3>
                    {stars > 0 && (
                        <span className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground" title="GitHub stars">
                            <Star className="h-3.5 w-3.5" /> {stars}
                        </span>
                    )}
                </div>
                <p className={cn('mt-2 leading-relaxed text-muted-foreground', variant === 'grid' ? 'line-clamp-3 text-sm' : 'line-clamp-4 text-base', lead && 'mt-4 lg:line-clamp-none')}>
                    {project.description}
                </p>
                <p className="mt-3 text-sm text-foreground/80">{project.tags.slice(0, lead ? 6 : 4).join(', ')}</p>
                <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-5 text-sm">
                    {project.slug && (
                        <Link href={`/projects/${project.slug}`} data-track="case_study_open" className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary">
                            <span className="link-draw">Case study</span> <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    )}
                    {hasLink(project.liveUrl) && (
                        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary">
                            <span className="link-draw">Visit site</span> <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                    )}
                    {hasLink(project.githubUrl) && (
                        <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground">
                            <span className="link-draw">Source</span> <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                    )}
                </div>
            </div>
        </article>
    );
}
