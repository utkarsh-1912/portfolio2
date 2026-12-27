import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import profileImage from '@/app/profile.jpg';
import { getAbout, getHero, getSkills } from '@/db/queries';
import { ScrubText } from '@/components/ui/scrub-text';
import { skipOptimization } from '@/lib/images';
import { cn } from '@/lib/utils';

/** The bio's first paragraph is the statement here, so the heading above it stays small. */
export async function AboutSection() {
  const [about, skills, hero] = await Promise.all([getAbout(), getSkills(), getHero()]);
  const [lead, ...rest] = about?.paragraphs ?? [];

  return (
    <section id="about" className="panels">
      <div className="panel py-20 max-md:py-12 md:py-32">
        <div className="container">
          <h2 className="text-lg font-medium text-muted-foreground">About</h2>
          {lead && (
            <ScrubText
              text={lead}
              className="mt-5 text-pretty font-headline text-3xl font-medium max-md:text-[1.65rem] leading-[1.12] tracking-[-0.035em] text-foreground md:text-6xl md:leading-[1.05]"
              inset={
                <span className="pill-open relative mx-1 inline-block h-[0.95em] w-[1.9em] overflow-hidden rounded-full bg-muted align-[-0.14em]">
                  <Image src={hero?.photoUrl || profileImage} alt={`Portrait of ${hero?.title || 'Utkarsh Gupta'}`} fill sizes="160px" className="object-cover object-[50%_40%]" unoptimized={skipOptimization(hero?.photoUrl)} />
                </span>
              }
            />
          )}
          <div className="mt-12 flex flex-col gap-6 max-md:mt-6 max-md:gap-3 md:ml-auto md:max-w-xl">
            {rest[0] && <p data-reveal="up" className="text-lg leading-relaxed text-muted-foreground">{rest[0]}</p>}
            <Link href="/about" data-reveal="up" className="group inline-flex min-h-11 w-fit items-center gap-2 text-base font-medium">
              <span className="link-draw">More about me</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>

      {/* Every skill group, so nothing is hidden behind the first few. Backend leads, in the accent colour. */}
      {skills.length > 0 && (
        <dl className="grid gap-1.5 max-sm:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4">
          {skills.map((group, i) => {
            const core = /backend/i.test(group.category);
            return (
              <div
                key={group.id}
                data-reveal="up"
                data-spotlight={core ? undefined : ''}
                style={{ '--i': i % 4 } as React.CSSProperties}
                className={cn('panel flex flex-col justify-between gap-3 p-6 max-sm:justify-start max-sm:gap-2 max-sm:p-4 sm:min-h-[13rem] sm:gap-8', core ? 'bg-primary text-primary-foreground' : 'flood')}
              >
                <dt className="font-headline text-2xl font-medium leading-tight tracking-[-0.03em] max-sm:text-lg">{group.category}</dt>
                <dd className={cn('text-sm leading-relaxed max-sm:text-[0.8125rem] max-sm:leading-normal', !core && 'text-muted-foreground')}>{group.items.map((item) => item.name).join(', ')}</dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}
