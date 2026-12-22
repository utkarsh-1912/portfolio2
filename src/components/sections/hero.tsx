import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Image from 'next/image';
import { skipOptimization } from '@/lib/images';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import profileImage from '@/app/profile.jpg';
import { AnimatedText } from '../ui/animated-text';
import { SplitText } from '../ui/split-text';
import { FitText } from '../ui/fit-text';
import { LocalClock } from '../ui/local-clock';
import { SocialLinks } from '../ui/social-links';
import { RollText } from '../ui/roll-text';
import { MarketPanel } from '../exchange/market-panel';
import { getHero } from '@/db/queries';

// Shown next to the live clock under the hero. Change to wherever you're based.
const CLOCK_TIME_ZONE = 'Asia/Kolkata';
const CLOCK_LABEL = 'India';

// Headline copy. The typed phrases (which continue "Hi, I'm …") and description come from the admin.
const HEADLINE = ['Building products.', 'Solving hard engineering problems.'];

export async function HeroSection() {
  const heroData = await getHero();
  const name = heroData?.title || 'Utkarsh Gupta';
  const roles = heroData?.roles?.length ? heroData.roles : [name];

  // Use DB photo URL if set, fall back to bundled static image
  const photoSrc = heroData?.photoUrl || profileImage;

  return (
    <section id="hero" className="relative -mt-[4.25rem] flex min-h-[100svh] w-full flex-col overflow-hidden bg-[hsl(var(--tint))] pt-[6.5rem] lg:pt-32">
      <div className="container relative z-10 flex flex-1 flex-col justify-center scroll-hero-out">
        <div className="grid grid-cols-1 items-end gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div data-reveal="up" className="flex items-center gap-3 text-lg md:text-xl">
              {/* Small portrait on phones, where the large one is hidden */}
              <span className="relative h-9 w-9 shrink-0 lg:hidden">
                <span aria-hidden="true" className="avatar-ring absolute -inset-0.5 rounded-full border border-primary/70" />
                <span className="absolute inset-0 overflow-hidden rounded-full bg-muted">
                  <Image src={photoSrc} alt="" fill sizes="36px" className="object-cover" unoptimized={skipOptimization(heroData?.photoUrl)} />
                </span>
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 rounded-full border border-primary" />
              </span>
              <p>
                <span className="standard-only text-muted-foreground">Hi, I&apos;m </span>
                <span className="exchange-only block text-muted-foreground sm:inline"><span lang="kn" className="text-primary">ನಮಸ್ಕಾರ</span>, I&apos;m </span>
                <AnimatedText phrases={roles} className="font-medium text-foreground" />
              </p>
            </div>

            {/* The heading's label is the full sentence; the split letters are only the visual */}
            <h1 aria-label={HEADLINE.join(' ')} className="mt-5 text-balance font-headline text-5xl font-semibold leading-[0.95] tracking-tight sm:text-6xl xl:text-7xl">
              <SplitText text={HEADLINE[0]} delay={1} decorative className="block" />{' '}
              <SplitText text={HEADLINE[1]} delay={2} decorative className="mt-1 block text-primary" />
            </h1>

            {heroData?.description && (
              <p data-reveal="up" style={{ '--i': 5 } as React.CSSProperties} className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:mt-8 md:text-xl">
                {heroData.description}
              </p>
            )}

            <div data-reveal="up" style={{ '--i': 6 } as React.CSSProperties} className="mt-8 flex flex-wrap items-center gap-3 sm:mt-10">
              <Button asChild size="lg" className="group h-12 rounded-full px-7 text-base">
                <Link href="/#projects" data-magnetic data-track="cta_view_work">
                  <RollText>View my work</RollText>
                  <ArrowRight className="ml-1 h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                </Link>
              </Button>
              <div className="flex items-center gap-1.5 lg:gap-3">
                <Button asChild variant="outline" size="lg" className="group h-12 rounded-full border-foreground/20 bg-transparent px-7 text-base hover:bg-foreground/5">
                  <Link href="/#contact" data-magnetic data-track="cta_get_in_touch" data-track-label="hero"><RollText>Get in touch</RollText></Link>
                </Button>
                {heroData?.resumeUrl && (
                  <Button asChild variant="outline" size="lg" className="group h-12 rounded-full border-foreground/20 bg-transparent px-5 text-base hover:bg-foreground/5 lg:hidden">
                    <a href={heroData.resumeUrl} data-track="resume_open" data-track-label="hero" target="_blank" rel="noopener noreferrer">
                      Resume <ArrowUpRight className="ml-1 h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </a>
                  </Button>
                )}
              </div>
            </div>

            <div data-reveal="up" style={{ '--i': 7 } as React.CSSProperties}>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-10">
                {heroData?.resumeUrl && (
                  <a
                    href={heroData.resumeUrl}
                    data-track="resume_open"
                    data-track-label="hero"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group hidden items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 font-mono text-xs uppercase tracking-widest transition-colors hover:border-foreground/40 lg:inline-flex"
                  >
                    Resume <ArrowUpRight className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                )}
                <SocialLinks data={heroData} />
              </div>
            </div>
          </div>

          {/* Exchange theme: the order book takes the portrait's place (its height is reserved while it loads) */}
          <div className="exchange-only min-h-[480px] w-full lg:col-span-5 lg:ml-auto lg:max-w-[480px]">
            <MarketPanel />
          </div>
          <div className="standard-only hidden lg:col-span-5 lg:block">
            <figure
              data-reveal="unclip"
              style={{ '--i': 3 } as React.CSSProperties}
              className="group relative ml-auto aspect-[4/5] w-full max-w-[420px] overflow-hidden rounded-[2rem] bg-muted"
            >
              <Image
                src={photoSrc}
                alt={`Portrait of ${name}`}
                fill
                sizes="420px"
                className="object-cover transition-transform duration-1000 group-hover:scale-[1.02]"
                priority
                unoptimized={skipOptimization(heroData?.photoUrl)}
              />
            </figure>
          </div>
        </div>
      </div>

      {/* Meta row + full-bleed name wordmark */}
      <div className="container relative z-10 mt-14">
        <div data-reveal="up" style={{ '--i': 9 } as React.CSSProperties} className="flex items-center justify-between border-t border-foreground/15 pt-3 eyebrow">
          <LocalClock timeZone={CLOCK_TIME_ZONE} label={CLOCK_LABEL} />
          <span className="hidden sm:inline">Portfolio — {new Date().getFullYear()}</span>
          <Link href="/#projects" className="inline-flex items-center gap-1 transition-colors hover:text-foreground">
            Scroll <ArrowDown className="h-3 w-3" />
          </Link>
        </div>
        <div aria-hidden="true">
          <FitText className="select-none pb-4 pt-2 font-headline font-semibold uppercase leading-[0.85] tracking-tighter text-foreground">
            <SplitText text={name} delay={2} decorative />
          </FitText>
        </div>
      </div>
    </section>
  );
}
