import Image from 'next/image';
import profileImage from '@/app/profile.jpg';
import { skipOptimization } from '@/lib/images';
import { SectionHeading } from '@/components/ui/section-heading';
import { RevealObserver } from '@/components/ui/reveal-observer';
import { CertificationCard } from './certifications';
import { SplitWords } from '@/components/ui/split-words';

export function AboutPageClient({ about, skills, certifications = [], liveStats, photoUrl }: { photoUrl?: string | null; about: any; skills: any[]; certifications?: any[]; liveStats?: React.ReactNode }) {
  const paragraphs: string[] = about?.paragraphs ?? [];
  const [lead, ...rest] = paragraphs;

  return (
    <div className="panels">
      <div className="grid gap-1.5 lg:grid-cols-12">
      <div className="panel page-head pb-14 md:pb-20 lg:col-span-8">
      <div className="container">
      <SectionHeading as="h1" label="About" title="Hello, I'm Utkarsh" className="[&_h1]:md:col-span-12" />

      {/* Bio */}
      <div>
        <div>
          {lead && (
            <SplitWords text={lead} className="font-headline text-2xl font-medium leading-snug tracking-tight md:text-4xl" />
          )}
          <div className="mt-10 max-w-2xl space-y-6 text-lg leading-relaxed text-muted-foreground">
            {rest.map((p, i) => (
              <p key={i} data-reveal="up" style={{ '--i': i + 1 } as React.CSSProperties}>{p}</p>
            ))}
          </div>
        </div>
      </div>
      </div>
      </div>
      <div className="iris panel min-h-[26rem] max-md:min-h-[20rem] w-auto bg-muted lg:col-span-4 lg:mt-[4.25rem]">
        <Image src={photoUrl || profileImage} alt="Portrait of Utkarsh Gupta" fill priority sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover object-[50%_30%]" unoptimized={skipOptimization(photoUrl)} />
      </div>
      </div>

      {/* Live coding stats (streamed in separately; see components/sections/live-stats.tsx) */}
      {liveStats}

      {/* Certifications */}
      {certifications.length > 0 && (
        <section id="profile-credentials" className="panel py-14 md:py-20"><div className="container">
          <div data-reveal="up" className="eyebrow flex items-center gap-4">
            <span>Certifications</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {certifications.map((cert, i) => (
              <div key={cert.id} data-reveal="up" style={{ '--i': i % 3 } as React.CSSProperties}>
                <CertificationCard cert={cert} index={i} />
              </div>
            ))}
          </div>
        </div></section>
      )}

      {/* Skills */}
      {skills.length > 0 && (
        <section id="profile-skills" className="panel py-14 md:py-20"><div className="container">
          <div data-reveal="up" className="eyebrow flex items-center gap-4">
            <span>Skills &amp; tools</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="mt-4">
            {skills.map((group, i) => (
              <div
                key={group.id ?? group.category}
                data-reveal="up"
                style={{ '--i': i % 3 } as React.CSSProperties}
                className="grid gap-4 border-b border-border py-8 max-md:gap-3 max-md:py-5 md:grid-cols-12"
              >
                <h2 className="font-headline text-2xl font-semibold tracking-tight md:col-span-4">{group.category}</h2>
                <ul className="flex flex-wrap gap-2 md:col-span-8">
                  {group.items.map((skill: { name: string }) => (
                    <li key={skill.name} className="rounded-full border border-border px-4 py-1.5 text-sm text-foreground/80">
                      {skill.name}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div></section>
      )}

      <RevealObserver />
    </div>
  );
}
