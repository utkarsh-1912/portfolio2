'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Images, Star } from 'lucide-react';
import { resolveImage, hasLink, skipOptimization, projectSlides } from '@/lib/images';
import { cn } from '@/lib/utils';
import { TileCover } from '@/components/ui/tile-cover';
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

type Variant = 'grid' | 'lead';

const SIZES: Record<Variant, string> = {
    grid: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 180px',
    lead: '(min-width: 768px) 100vw, 84vw',
};

/**
 * Project card. `grid` is the /projects archive; `lead` fills a full-height panel on the home
 * page, with a wide cover above a row of title, description and links.
 */
export function ProjectCard({ project, variant = 'grid', onOpen }: { project: ProjectCardData; variant?: Variant; onOpen: () => void }) {
    const img = resolveImage(project.imageUrl);
    const extra = projectSlides(project).length - 1;
    const stars = project.githubStats?.stargazers_count ?? 0;
    const lead = variant === 'lead';

    return (
        <article className={cn('group flex h-full flex-col', lead ? 'p-3 sm:p-4' : 'max-sm:flex-row max-sm:gap-4')}>
            {/* Visuals are plain decoration; an invisible full-size button on top is the control,
                so its accessible name ("Open details for …") matches what it contains */}
            <div data-spotlight data-tilt={lead ? undefined : ''} data-cover={project.id} className={cn('relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-muted', lead ? 'lg:aspect-auto lg:min-h-0 lg:flex-1' : 'max-sm:aspect-square max-sm:w-28 max-sm:shrink-0 max-sm:self-start')}>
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
                {lead && <TileCover />}
                {extra > 0 && (
                    <span aria-hidden="true" className="absolute right-3 top-3 max-sm:right-1.5 max-sm:top-1.5 inline-flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-xs text-foreground">
                        <Images className="h-3 w-3" /> +{extra}
                    </span>
                )}
                <button type="button" onClick={onOpen} data-cursor="View" className="absolute inset-0 z-[2] rounded-2xl">
                    <span className="sr-only">Open details for {project.title}</span>
                </button>
            </div>

            {/* Tapping the text opens the project too: on phones the cover is only a thumbnail */}
            <div
                onClick={(e) => { if (!(e.target as Element).closest('a')) onOpen(); }}
                className={cn('mt-5 flex cursor-pointer flex-col', lead ? 'px-2 pb-3 max-md:flex-1 max-md:pb-0 lg:grid lg:grid-cols-12 lg:gap-x-8' : 'min-w-0 flex-1 px-2 max-sm:mt-1 max-sm:px-0')}
            >
                <div className={cn('flex items-start justify-between gap-4', lead && 'lg:col-span-5')}>
                    <h3
                        className={cn(
                            'font-headline font-semibold tracking-tight text-foreground',
                            variant === 'grid' && 'text-xl',
                            lead && 'break-words text-4xl font-medium max-md:text-3xl tracking-[-0.045em] lg:text-[clamp(2.5rem,4.4vw,5rem)] lg:leading-[0.95]'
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
                <p className={cn('mt-2 leading-relaxed text-muted-foreground', variant === 'grid' ? 'line-clamp-3 text-sm max-sm:mt-1 max-sm:line-clamp-2' : 'line-clamp-4 text-base max-md:line-clamp-3', lead && 'mt-4 max-md:mt-2 lg:col-span-5 lg:col-start-6 lg:row-start-1 lg:mt-1')}>
                    {project.description}
                </p>
                <p className={cn('mt-3 text-sm text-foreground/80', !lead && 'max-sm:hidden', lead && 'max-md:line-clamp-1 lg:col-span-5 lg:col-start-6')}>{project.tags.slice(0, lead ? 6 : 4).join(', ')}</p>
                <div className={cn('mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-5 text-sm max-md:pt-1 max-md:[&>a]:min-h-11', lead && 'lg:col-span-2 lg:col-start-11 lg:row-start-1 lg:mb-auto lg:mt-1 lg:flex-col lg:items-end lg:pr-2 lg:pt-0 lg:text-base')}>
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
