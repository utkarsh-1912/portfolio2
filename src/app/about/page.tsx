import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getAbout, getSkills, getCertifications, getHero } from '@/db/queries';
import { AboutPageClient } from '@/components/sections/about-page-client';
import { LiveStats, LiveStatsSkeleton } from '@/components/sections/live-stats';

// Served from cache; admin saves refresh it at once, and a page built during a database blip heals in 5 minutes
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'About',
  description: 'Background, skills, certifications and live coding stats of Utkarsh Gupta.',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  // Only the fast database reads block the page; third-party stats stream in afterwards
  const [about, skills, certifications, hero] = await Promise.all([getAbout(), getSkills(), getCertifications(), getHero()]);

  return (
    <AboutPageClient
      photoUrl={hero?.photoUrl}
      about={about}
      skills={skills}
      certifications={certifications}
      liveStats={
        <Suspense fallback={<LiveStatsSkeleton />}>
          <LiveStats />
        </Suspense>
      }
    />
  );
}
