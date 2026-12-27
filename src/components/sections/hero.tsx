import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { AnimatedText } from '../ui/animated-text';
import { ChromeMark } from '../ui/chrome-mark';
import { SplitText } from '../ui/split-text';
import { LocalClock } from '../ui/local-clock';
import { SocialLinks } from '../ui/social-links';
import { RollText } from '../ui/roll-text';
import { MarketPanel } from '../exchange/market-panel';
import { getHero } from '@/db/queries';

// Shown in the hero's top corner. Change to wherever you're based.
const CLOCK_TIME_ZONE = 'Asia/Kolkata';
const CLOCK_LABEL = 'India';

// Headline copy. The typed phrases (which continue "Hi, I'm …") and description come from the admin.
const HEADLINE = ['Building products.', 'Solving hard engineering problems.'];

/**
 * The chrome </> mark sits behind a headline set as large as the panel allows, right-aligned so
 * the two overlap. On phones the mark
 * closes the panel instead, edge to edge under the text. In the Exchange theme the order book takes the left column
 * and everything else lines up beside it (see exchange.css).
 */
export async function HeroSection() {
  const heroData = await getHero();
  const name = heroData?.title || 'Utkarsh Gupta';
  const roles = heroData?.roles?.length ? heroData.roles : [name];

  return (
    <section id="hero" className="panel -mt-[4.25rem] flex min-h-[calc(100svh-0.75rem)] flex-col">
      <div className="container hero-grid flex-1 pb-24 pt-24 max-md:gap-y-5 max-md:pb-20 max-md:pt-24 lg:pt-28">
        <div className="relative [grid-area:visual]">
          <div className="standard-only relative mx-auto h-[19rem] w-full max-w-[24rem] max-md:-mx-4 max-md:h-[72vw] max-md:w-auto max-md:max-w-none sm:h-[24rem] lg:h-full lg:max-w-none">
            <ChromeMark className="absolute left-1/2 top-1/2 w-[24rem] -translate-x-1/2 -translate-y-1/2 max-md:w-[104%] sm:w-[30rem] lg:left-0 lg:w-[clamp(34rem,48vw,46rem)] lg:-translate-x-[6%] lg:-translate-y-[46%]" />
          </div>
          {/* Exchange theme: its height is reserved while it loads */}
          <div className="exchange-only min-h-[480px] w-full lg:h-full">
            <MarketPanel />
          </div>
        </div>

        <div data-reveal="up" style={{ '--i': 6 } as React.CSSProperties} className="hero-meta hidden items-center justify-end gap-8 [grid-area:meta] lg:flex">
          <span className="eyebrow"><LocalClock timeZone={CLOCK_TIME_ZONE} label={CLOCK_LABEL} /></span>
          <SocialLinks data={heroData} />
        </div>

        {/* The heading's label is the full sentence; the split letters are only the visual */}
        <h1 aria-label={HEADLINE.join(' ')} data-wave className="hero-head display relative z-10 self-end text-[clamp(2.7rem,13vw,5.5rem)] max-md:text-[9.2vw] [grid-area:head] lg:text-right lg:text-[clamp(4.5rem,min(8.1vw,14.5svh),7.8rem)]">
          <SplitText text={HEADLINE[0]} delay={1} decorative className="block" />{' '}
          <SplitText text={HEADLINE[1]} delay={3} decorative className="block text-primary" />
        </h1>

        <div className="relative z-10 self-end [grid-area:text]">
          <p data-reveal="up" className="text-lg md:text-xl">
            <span className="standard-only text-muted-foreground">Hi, I&apos;m </span>
            <span className="exchange-only text-muted-foreground"><span lang="kn" className="text-primary">ನಮಸ್ಕಾರ</span>, I&apos;m </span>
            <AnimatedText phrases={roles} className="font-medium text-foreground" />
          </p>
          {heroData?.description && (
            <p data-reveal="up" style={{ '--i': 4 } as React.CSSProperties} className="mt-3 max-w-md text-base max-md:mt-2 max-md:text-[0.9375rem] max-md:leading-normal leading-relaxed text-muted-foreground">
              {heroData.description}
            </p>
          )}
          <div data-reveal="up" style={{ '--i': 5 } as React.CSSProperties} className="mt-6 flex flex-wrap items-center gap-2 max-md:mt-5">
            <Button asChild size="lg" className="group h-12 rounded-full px-6 text-base max-md:flex-1 max-md:px-4 max-[379px]:px-2 max-[379px]:text-sm">
              <Link href="/#projects" data-magnetic data-track="cta_view_work">
                <RollText>View my work</RollText>
                <ArrowDown className="bob ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="group h-12 rounded-full border-foreground/20 bg-background px-6 text-base max-md:flex-1 max-md:px-4 max-[379px]:px-2 max-[379px]:text-sm hover:bg-muted hover:text-foreground">
              <Link href="/#contact" data-magnetic data-track="cta_get_in_touch" data-track-label="hero">
                <RollText>Get in touch</RollText> <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            {heroData?.resumeUrl && (
              <a href={heroData.resumeUrl} data-track="resume_open" data-track-label="hero" target="_blank" rel="noopener noreferrer" className="group inline-flex h-12 items-center justify-center gap-1 px-3 text-base font-medium max-md:w-full max-md:rounded-full max-md:border max-md:border-foreground/20 max-md:bg-background">
                <span className="link-draw">Resume</span> <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            )}
          </div>
          <div data-reveal="up" style={{ '--i': 6 } as React.CSSProperties} className="mt-6 max-md:mt-2 lg:hidden"><SocialLinks data={heroData} /></div>
        </div>
      </div>
    </section>
  );
}
