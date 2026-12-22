import { getHero, getAbout, getProjects, getEducation, getBlogs, getContacts, getSkills, getCertifications, getTestimonials, getAllPages } from '../../db/queries';
import { AdminHeroForm } from '../../components/admin/hero-form';
import { AdminAboutForm } from '../../components/admin/about-form';
import { AdminProjectsForm } from '../../components/admin/projects-form';
import { AdminEducationForm } from '../../components/admin/education-form';
import { AdminBlogsForm } from '../../components/admin/blogs-form';
import { AdminContactsView } from '../../components/admin/contacts-list';
import { AdminCertificationsForm } from '../../components/admin/certifications-form';
import { AdminDashboard } from '../../components/admin/dashboard';
import { AdminTestimonialsForm } from '../../components/admin/testimonials-form';
import { AdminPagesForm } from '../../components/admin/pages-form';

export const dynamic = 'force-dynamic';

export default async function AdminPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const rawParams = await searchParams;
    const tab = (rawParams?.tab as string) || 'dashboard';

    const [hero, about, projects, education, skillsData, blogs, contacts, certifications, testimonials, sitePages] = await Promise.all([
        getHero(),
        getAbout(),
        getProjects({ includeDrafts: true }),
        getEducation(),
        getSkills(),
        getBlogs({ includeDrafts: true }),
        getContacts(),
        getCertifications({ includeDrafts: true }),
        getTestimonials({ includeDrafts: true }),
        getAllPages(),
    ]);

    return (
        <>
            {tab === 'dashboard' && <AdminDashboard {...{ hero, projects, blogs, certifications, education, contacts }} />}
            {tab === 'hero' && <AdminHeroForm initialData={hero} />}
            {tab === 'about' && <AdminAboutForm initialData={about} skillsData={skillsData} />}
            {tab === 'projects' && <AdminProjectsForm initialData={projects} />}
            {tab === 'education' && <AdminEducationForm initialData={education} />}
            {tab === 'certifications' && <AdminCertificationsForm initialData={certifications} />}
            {tab === 'blogs' && <AdminBlogsForm initialData={blogs} />}
            {tab === 'contacts' && <AdminContactsView initialData={contacts} />}
            {tab === 'testimonials' && <AdminTestimonialsForm initialData={testimonials} />}
            {tab === 'pages' && <AdminPagesForm initialData={sitePages as any} />}
        </>
    );
}
