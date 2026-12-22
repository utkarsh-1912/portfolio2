import { getEducation } from '@/db/queries';
import { SectionHeading } from '@/components/ui/section-heading';
import { CertificationRows } from './certifications';
import { TimelineList } from './timeline-list';

export async function EducationSection() {
  const education = await getEducation();
  if (education.length === 0) return null;

  return (
    <section id="education" className="panel py-16 md:py-24">
      <div className="container">
        <SectionHeading title="Experience" className="mb-8 md:mb-10" />
        <TimelineList items={education} />
        <CertificationRows />
      </div>
    </section>
  );
}
