import { getProjects } from '@/db/queries';
import { toProjectSummary } from '@/lib/projects';
import { ProjectsSectionClient } from './projects-client';

const LEAD_COUNT = 3;
const MORE_COUNT = 5;

/**
 * Home page work: up to three projects shown large (the featured ones, in their admin order,
 * topped up from the rest), then the next few as a compact list.
 */
export async function ProjectsSection() {
  const projects = (await getProjects()).map(toProjectSummary); // featured first
  if (projects.length === 0) return null;

  return (
    <ProjectsSectionClient
      lead={projects.slice(0, LEAD_COUNT)}
      more={projects.slice(LEAD_COUNT, LEAD_COUNT + MORE_COUNT)}
      total={projects.length}
    />
  );
}
