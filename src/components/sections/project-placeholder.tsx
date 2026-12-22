import { cn } from '@/lib/utils';

/**
 * Cover shown when a project has no screenshot yet: its name set as large as the tile allows.
 * The colour comes from the title, so a project keeps the same one everywhere.
 * Sized in container units, so it fills a small card and a full-width slide alike.
 * (`tags` is accepted for callers that pass it, but not drawn: it's always listed beside the tile.)
 */
export function ProjectPlaceholder({ title, className }: { title: string; tags?: string[]; className?: string }) {
    const longestWord = Math.max(...title.split(/\s+/).map((w) => w.length), 1);
    // Bold grotesk letters average under 0.6em per letter; keep the longest word inside ~86% of the width
    const size = Math.min(22, 86 / (longestWord * 0.6));
    const tone = ([...title].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 4) + 1;
    return (
        <div aria-hidden="true" className="absolute inset-0 [container-type:inline-size]">
            <div className={cn('flex h-full items-end p-[5cqw]', className)} style={{ backgroundColor: `hsl(var(--cover-${tone}))` }}>
                <p className="font-headline font-semibold leading-[0.88] tracking-tighter text-white" style={{ fontSize: `${size}cqw` }}>
                    {title}
                </p>
            </div>
        </div>
    );
}
