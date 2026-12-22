import { HeroSection } from '@/components/sections/hero';
import { AboutSection } from '@/components/sections/about';
import { ProjectsSection } from '@/components/sections/projects';
import { ContactSection } from '@/components/sections/contact';
import { EducationSection } from '@/components/sections/education';
import { BlogSection } from '@/components/sections/blog';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getHero } from '@/db/queries';
import { RevealObserver } from '@/components/ui/reveal-observer';
import { SkillsMarquee } from '@/components/sections/skills-marquee';
import { GitHubActivitySection } from '@/components/sections/github-activity';
import { TestimonialsSection } from '@/components/sections/testimonials';

export const metadata: Metadata = {
  // Page-level alternates replace the layout's, so the RSS link is repeated here
  alternates: { canonical: '/', types: { 'application/rss+xml': [{ url: '/feed.xml', title: 'Utkarsh Gupta — Writing' }] } },
};

export default async function Home() {
  const heroData = await getHero();

  return (
    <div className="panels p-1.5">
      <HeroSection />
      <SkillsMarquee />
      <ProjectsSection />
      <EducationSection />
      <AboutSection />
      {/* Streams in after the rest of the page, since it waits on GitHub */}
      <Suspense fallback={<div className="panel band min-h-[70vh]" aria-hidden="true" />}>
        <GitHubActivitySection />
      </Suspense>
      <TestimonialsSection />
      <BlogSection />
      <ContactSection heroData={heroData} />
      {/* Last child, so its effect runs after the sections above have hydrated */}
      <RevealObserver />
    </div>
  );
}
