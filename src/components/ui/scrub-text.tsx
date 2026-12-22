import { cn } from '@/lib/utils';

/**
 * A statement whose words fill in as it scrolls up the screen (CSS scroll timeline; plain text
 * where that isn't supported). `inset` is placed inline after the first few words.
 */
export function ScrubText({ text, inset, insetAfter = 5, className }: { text: string; inset?: React.ReactNode; insetAfter?: number; className?: string }) {
    const words = text.split(/\s+/);
    return (
        <p className={cn('scrub-text', className)}>
            {words.map((word, i) => (
                <span key={i}>
                    <span className="scrub-word" style={{ '--p': i / words.length } as React.CSSProperties}>{word}</span>{' '}
                    {i === insetAfter - 1 && inset && <>{inset}{' '}</>}
                </span>
            ))}
        </p>
    );
}
