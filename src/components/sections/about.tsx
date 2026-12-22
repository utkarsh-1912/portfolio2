import { getAbout, getSkills } from '@/db/queries';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SplitWords } from '@/components/ui/split-words';

/** The bio's first paragraph is the statement here, so the heading above it stays small. */
export async function AboutSection() {
  const [about, skills] = await Promise.all([getAbout(), getSkills()]);
  const [lead, ...rest] = about?.paragraphs ?? [];

  return (
    <section id="about" className="relative w-full border-t border-border bg-muted/60 py-20 md:py-28">
      <div className="container">
        <h2 className="text-lg font-medium text-muted-foreground">About</h2>
        {lead && (
          <SplitWords text={lead} className="mt-4 max-w-5xl text-pretty font-headline text-2xl font-medium leading-snug tracking-tight text-foreground md:text-4xl" />
        )}
        <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-16">
          {rest[0] && (
            <p data-reveal="up" className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{rest[0]}</p>
          )}
          <Link href="/about" data-reveal="up" className="group inline-flex shrink-0 items-center gap-2 text-base font-medium">
            <span className="link-draw">More about me</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Every skill group, so nothing is hidden behind the first few */}
        {skills.length > 0 && (
          <dl data-reveal="up" className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {skills.map((group) => (
              <div key={group.id} className="border-t border-border pt-4">
                <dt className="font-medium">{group.category}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{group.items.map((item) => item.name).join(', ')}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
