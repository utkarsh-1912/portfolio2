'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { parseDuration } from '@/lib/timeline';
import { withTransition } from '@/lib/view-transition';

type Entry = { id: number; degree: string; institution: string; duration: string; description: string; icon: string; startDate?: string | null; endDate?: string | null };
type Filter = 'all' | 'work' | 'education';

const isWork = (e: Entry) => e.icon === 'Briefcase';
const vars = (v: Record<string, string | number>) => v as React.CSSProperties;

/** Organisation name for matching, ignoring case, spacing and punctuation. */
const orgKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '');

/**
 * Groups back-to-back work entries at the same organisation (the list is newest first), so a
 * promotion reads as one company with a progression of roles rather than separate jobs.
 */
function groupRoles(items: Entry[]): Entry[][] {
    const groups: Entry[][] = [];
    for (const item of items) {
        const last = groups[groups.length - 1];
        if (last && isWork(item) && isWork(last[0]) && orgKey(last[0].institution) === orgKey(item.institution)) last.push(item);
        else groups.push([item]);
    }
    return groups;
}

const parts = (duration: string) => duration.split(/\s*[-–—]\s*|\s+to\s+/i);

/** "Jul 2024 - Present" from the oldest role's start to the newest role's end. */
const span = (group: Entry[]) => `${parts(group[group.length - 1].duration)[0]} - ${parts(group[0].duration)[1] ?? 'Present'}`;

/** Months since year 0, so dates can be compared and placed on the career map. */
const monthIndex = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;

/** First month and the month after the last. Null when the entry has no usable start. */
function range(group: Entry[], now: number) {
    const dates = (e: Entry) => (e.startDate ? { startDate: e.startDate, endDate: e.endDate ?? null } : parseDuration(e.duration));
    const { startDate } = dates(group[group.length - 1]);
    const { endDate } = dates(group[0]);
    if (!startDate) return null;
    return { from: monthIndex(startDate), to: endDate ? monthIndex(endDate) + 1 : now + 1, ongoing: !endDate };
}

/** "2 yrs 6 mos". Only for ranges that name their months: "2020 - 2024" isn't precise enough to count. */
function tenure(group: Entry[], now: number) {
    const r = range(group, now);
    if (!r || !parts(span(group)).every((p) => /[a-z]{3}/i.test(p))) return null;
    const [y, m] = [Math.floor((r.to - r.from) / 12), (r.to - r.from) % 12];
    return [y && `${y} yr${y > 1 ? 's' : ''}`, m && `${m} mo${m > 1 ? 's' : ''}`].filter(Boolean).join(' ');
}

/** One sentence per line, so a description can be scanned. */
function Description({ text, className }: { text: string; className?: string }) {
    const lines = text.split(/(?<=[a-z)]\.)\s+(?=[A-Z])/);
    if (lines.length < 2) return <p className={cn('leading-relaxed text-muted-foreground', className)}>{text}</p>;
    return (
        <ul className={cn('space-y-2.5 leading-relaxed text-muted-foreground', className)}>
            {lines.map((line) => (
                <li key={line} className="relative pl-6 before:absolute before:left-0 before:top-[0.8em] before:h-px before:w-3 before:bg-primary">{line}</li>
            ))}
        </ul>
    );
}

/** A description that phones keep folded until asked for. Wider screens always show it. */
function FoldedDescription({ text, className, label }: { text: string; className?: string; label: string }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 flex min-h-11 items-center gap-1.5 text-sm font-medium md:hidden">
                {open ? 'Hide details' : 'Show details'}<span className="sr-only"> for {label}</span>
                <ChevronDown aria-hidden="true" className={cn('h-4 w-4 text-primary transition-transform duration-300', open && 'rotate-180')} />
            </button>
            <div className={cn(!open && 'max-md:hidden', 'max-md:pb-2')}><Description text={text} className={className} /></div>
        </>
    );
}

/** Work and study drawn to scale by year. Each bar jumps to its card. */
function CareerMap({ groups, now, active, onActive }: { groups: Entry[][]; now: number; active: number | null; onActive: (id: number | null) => void }) {
    const bars = groups.flatMap((group) => {
        const r = range(group, now);
        return r ? [{ id: group[0].id, group, ...r }] : [];
    });
    if (bars.length < 2) return null;

    const start = Math.floor(Math.min(...bars.map((b) => b.from)) / 12) * 12;
    const total = now + 1 - start;
    const years = Array.from({ length: Math.ceil(total / 12) }, (_, i) => start / 12 + i);
    const short = (bar: { from: number; to: number }) => (bar.to - bar.from) / total < 0.1;
    const at = (month: number) => `${((month - start) / total) * 100}%`;

    // Overlapping entries drop to the next free lane
    const lanes: number[] = [];
    const placed = [...bars].sort((a, b) => a.from - b.from).map((bar) => {
        let lane = lanes.findIndex((end) => end <= bar.from);
        if (lane < 0) lane = lanes.length;
        lanes[lane] = bar.to;
        return { ...bar, lane };
    });

    const jump = (id: number) => {
        const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById(`entry-${id}`)?.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
    };

    return (
        <div data-reveal="up" role="group" aria-label="Career map" className="relative mt-12 max-md:mt-8 md:mt-16">
            <div className="relative" style={{ height: `${lanes.length * 3.25}rem` }}>
                {years.map((y) => <span key={y} aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ left: at(y * 12) }} />)}
                {placed.map((bar, i) => (
                    <button
                        key={bar.id}
                        type="button"
                        onClick={() => jump(bar.id)}
                        onPointerEnter={() => onActive(bar.id)}
                        onPointerLeave={() => onActive(null)}
                        onFocus={() => onActive(bar.id)}
                        onBlur={() => onActive(null)}
                        aria-label={`${bar.group[0].degree}, ${bar.group[0].institution}, ${span(bar.group)}`}
                        className={cn(
                            'career-bar absolute flex h-11 items-center overflow-hidden rounded-full text-left text-sm font-medium transition-[opacity,background-color,color] duration-300',
                            short(bar) ? 'px-1' : 'px-4',
                            isWork(bar.group[0]) ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-foreground hover:text-background',
                            active !== null && active !== bar.id && 'opacity-40'
                        )}
                        style={{ left: at(bar.from), width: `max(2.75rem, calc(${at(bar.to)} - ${at(bar.from)} - 2px))`, top: `${bar.lane * 3.25}rem`, ...vars({ '--i': i }) }}
                    >
                        {/* A bar only a few months long has room for an initial, not a name */}
                        <span aria-hidden="true" className={cn('truncate', short(bar) && 'mx-auto')}>{short(bar) ? bar.group[0].institution[0] : bar.group[0].institution}</span>
                        {bar.ongoing && <span aria-hidden="true" className="live-dot ml-auto h-2 w-2 shrink-0 rounded-full bg-current" />}
                    </button>
                ))}
            </div>
            <div aria-hidden="true" className="relative mt-3 h-4 font-mono text-xs tabular-nums text-muted-foreground">
                {years.map((y, i) => <span key={y} className={cn('absolute', i % 2 && 'hidden sm:inline')} style={{ left: at(y * 12) }}>{y}</span>)}
            </div>
        </div>
    );
}

/**
 * Experience: a career map, then the current job on a deep panel and everything else as cards,
 * with All / Work / Education filters. `now` ("YYYY-MM") comes from the server so both renders agree.
 */
export function TimelineList({ items, now: month, heading }: { items: Entry[]; now: string; heading: React.ReactNode }) {
    const [filter, setFilter] = useState<Filter>('all');
    const [active, setActive] = useState<number | null>(null);
    const now = monthIndex(month);
    const counts = { all: items.length, work: items.filter(isWork).length, education: items.filter((e) => !isWork(e)).length };
    const groups = groupRoles(items.filter((e) => filter === 'all' || (filter === 'work') === isWork(e)));
    const lead = groups[0] && isWork(groups[0][0]) ? groups[0] : null;
    const rest = lead ? groups.slice(1) : groups;

    return (
        <>
            <div className="panel py-16 max-md:py-12 md:py-24">
                <div className="container">
                    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                        {heading}
                        <div role="tablist" aria-label="Filter timeline" className="flex w-fit gap-1 rounded-full bg-muted p-1">
                            {(['all', 'work', 'education'] as const).map((f) => (
                                <button
                                    key={f}
                                    type="button"
                                    role="tab"
                                    aria-selected={filter === f}
                                    onClick={() => void withTransition('vt-filter', () => setFilter(f))}
                                    className={cn(
                                        'rounded-full px-4 py-2 text-sm capitalize transition-colors',
                                        filter === f ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
                                    )}
                                >
                                    {f} <span className="ml-1 font-mono text-xs">{counts[f]}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    <CareerMap groups={groupRoles(items)} now={now} active={active} onActive={setActive} />
                </div>
            </div>

            <ol className="grid gap-1.5 md:grid-cols-2">
                {lead && (
                    <li
                        id={`entry-${lead[0].id}`}
                        data-reveal="up"
                        data-glide
                        style={vars({ '--glide': `entry-${lead[0].id}` })}
                        className="panel band p-6 py-10 max-md:py-8 sm:p-10 md:col-span-2 lg:p-14"
                    >
                        <div className="grid gap-12 max-md:gap-8 lg:grid-cols-12 lg:gap-8">
                            <div className="flex flex-col justify-between gap-10 max-md:gap-5 lg:col-span-5">
                                <p className="eyebrow flex items-center gap-2.5">
                                    {range(lead, now)?.ongoing && <span aria-hidden="true" className="live-dot h-2 w-2 rounded-full bg-primary" />}
                                    Work · {span(lead)}
                                </p>
                                <div>
                                    <p className="display text-[clamp(3rem,7.5vw,7.5rem)] text-foreground">{lead[0].institution}</p>
                                    {tenure(lead, now) && <p className="mt-4 font-headline text-2xl font-medium tracking-[-0.03em] text-primary md:text-3xl">{tenure(lead, now)}</p>}
                                </div>
                            </div>
                            {/* Newest role first, joined by a line to show the progression */}
                            <ul className="relative space-y-10 max-md:space-y-6 lg:col-span-6 lg:col-start-7">
                                {lead.map((role, i) => (
                                    <li key={role.id} className="relative pl-8">
                                        {i < lead.length - 1 && <span aria-hidden="true" className="absolute -bottom-12 left-[5px] top-4 w-px bg-primary/50" />}
                                        <span aria-hidden="true" className={cn('absolute left-0 top-2.5 h-[11px] w-[11px] rounded-full border-2 border-primary', i === 0 && 'bg-primary')} />
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                                            <h3 className="font-headline text-2xl font-medium tracking-[-0.035em] text-foreground md:text-4xl">{role.degree}</h3>
                                            {i === 0 && lead.length > 1 && <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">Promoted</span>}
                                        </div>
                                        {lead.length > 1 && <p className="mt-2 font-mono text-xs tabular-nums text-muted-foreground">{role.duration}</p>}
                                        {i === 0
                                            ? <Description text={role.description} className="mt-4 md:text-lg" />
                                            : <FoldedDescription text={role.description} label={role.degree} className="mt-4 max-md:mt-1 md:text-lg" />}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </li>
                )}
                {rest.map((group, i) => {
                    const [first] = group;
                    const length = isWork(first) ? tenure(group, now) : null;
                    return (
                        <li
                            key={first.id}
                            id={`entry-${first.id}`}
                            data-reveal="up"
                            data-glide
                            data-spotlight
                            style={vars({ '--i': i % 2, '--glide': `entry-${first.id}` })}
                            // An odd card out takes the whole row, so the grid never ends in a gap
                            className={cn('panel flex flex-col justify-between gap-12 p-6 transition-shadow max-md:gap-3 max-md:pb-3 max-md:pt-5 duration-300 sm:p-10', active === first.id && 'shadow-[inset_0_0_0_2px_hsl(var(--primary))]', i === rest.length - 1 && rest.length % 2 === 1 && 'md:col-span-2')}
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <p className="font-headline text-xl font-medium tabular-nums tracking-[-0.03em]">{span(group)}</p>
                                <p className="eyebrow">{isWork(first) ? 'Work' : 'Education'}{length && ` · ${length}`}</p>
                            </div>
                            <div>
                                <p className="text-primary">{first.institution}</p>
                                {group.map((role) => (
                                    <div key={role.id} className="mt-2 [&+&]:mt-8">
                                        <h3 className="font-headline text-3xl font-medium leading-[1.05] tracking-[-0.04em] text-foreground max-md:text-2xl lg:text-4xl">{role.degree}</h3>
                                        {group.length > 1 && <p className="mt-2 font-mono text-xs tabular-nums text-muted-foreground">{role.duration}</p>}
                                        <FoldedDescription text={role.description} label={role.degree} className="mt-4 max-w-2xl max-md:mt-1" />
                                    </div>
                                ))}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </>
    );
}
