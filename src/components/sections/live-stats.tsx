import { ArrowUpRight } from 'lucide-react';
import { getCodeforcesStats, getLeetCodeStats, getGitHubUserStats } from '@/lib/api-stats';
import { CountUp } from '@/components/ui/count-up';

type Stat = { label: string; value: string | number; detail: string; href: string };

function Heading() {
    return (
        <h2 className="sr-only">Live stats</h2>
    );
}

/** Same footprint as the real tiles, so nothing jumps when the stats arrive. */
export function LiveStatsSkeleton() {
    return (
        <section aria-busy="true" aria-label="Loading live stats">
            <Heading />
            <div className="grid grid-cols-3 gap-1.5">
                {['GitHub', 'LeetCode', 'Codeforces'].map((label) => (
                    <div key={label} className="panel flex flex-col p-8 max-sm:px-3.5 max-sm:py-5">
                        <span className="eyebrow">{label}</span>
                        <span className="mt-8 h-14 w-28 max-sm:mt-4 max-sm:h-9 max-sm:w-full animate-pulse rounded-xl bg-muted" />
                        <span className="mt-3 h-4 w-40 max-sm:h-12 max-sm:w-full animate-pulse rounded bg-muted" />
                    </div>
                ))}
            </div>
        </section>
    );
}

/**
 * GitHub / LeetCode / Codeforces numbers. Rendered inside <Suspense> so these third-party
 * APIs stream in after the rest of the About page instead of blocking it.
 */
export async function LiveStats() {
    const [ghStats, lcStats, cfStats] = await Promise.all([
        getGitHubUserStats('utkarsh-1912'),
        getLeetCodeStats('user7883p'),
        getCodeforcesStats('utkarsh191201'),
    ]);

    const stats: Stat[] = [];
    if (ghStats) {
        stats.push({ label: 'GitHub', value: ghStats.public_repos, detail: ghStats.followers >= 10 ? `public repos · ${ghStats.followers} followers` : 'public repos', href: ghStats.html_url });
    }
    if (lcStats && lcStats.status === 'success') {
        stats.push({
            label: 'LeetCode',
            value: lcStats.totalSolved,
            detail: `solved · ${lcStats.easySolved} easy / ${lcStats.mediumSolved} medium / ${lcStats.hardSolved} hard`,
            href: 'https://leetcode.com/u/user7883p',
        });
    }
    if (cfStats) {
        stats.push({
            label: 'Codeforces',
            value: cfStats.rating || '—',
            detail: `rating · max ${cfStats.maxRank} (${cfStats.maxRating})`,
            href: `https://codeforces.com/profile/${cfStats.handle}`,
        });
    }
    if (stats.length === 0) return null;

    return (
        <section>
            <Heading />
            <div className="grid grid-cols-3 gap-1.5">
                {stats.map((s, i) => (
                    <a
                        key={s.label}
                        href={s.href}
                        target="_blank"
                        rel="noreferrer"
                        data-reveal="up"
                        style={{ '--i': i } as React.CSSProperties}
                        data-spotlight
                        className="panel flood group flex flex-col p-8 max-sm:px-3.5 max-sm:py-5"
                    >
                        <span className="eyebrow flex items-center justify-between max-sm:text-[0.6875rem] max-sm:normal-case max-sm:tracking-normal">
                            {s.label}
                            <ArrowUpRight className="h-3.5 w-3.5 max-sm:hidden transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </span>
                        <CountUp value={s.value} className="mt-8 font-headline text-7xl max-sm:mt-4 max-sm:text-3xl font-medium tabular-nums tracking-[-0.055em]" />
                        <span className="mt-2 text-sm max-sm:text-xs text-muted-foreground">{s.detail}</span>
                    </a>
                ))}
            </div>
        </section>
    );
}
