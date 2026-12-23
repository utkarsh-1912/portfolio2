import { getCertifications, getEducation } from '@/db/queries';
import { SectionHeading } from '@/components/ui/section-heading';
import { CertificationRows } from './certifications';
import { TimelineList } from './timeline-list';

export async function EducationSection() {
  const [education, certifications] = await Promise.all([getEducation(), getCertifications()]);
  if (education.length === 0) return null;

  return (
    <section id="education" className="panels">
      <TimelineList items={education} now={new Date().toISOString().slice(0, 7)} heading={<SectionHeading title="Experience" className="mb-0 md:mb-0" />} />
      {certifications.length > 0 && (
        <div className="panel py-10 md:py-14">
          <div className="container"><CertificationRows /></div>
        </div>
      )}
    </section>
  );
}
