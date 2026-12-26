import type { Metadata } from 'next';
import { getBlogs } from '@/db/queries';
import { toArticleSummary } from '@/lib/site';
import { BlogPageClient } from '@/components/sections/blog-page-client';

// Served from cache; admin saves refresh it at once, and a page built during a database blip heals in 5 minutes
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Writing',
  description: 'Articles by Utkarsh Gupta on web development, engineering and technology.',
  alternates: { canonical: '/blog' },
};

export default async function BlogPage() {
  const posts = (await getBlogs()).map(toArticleSummary);

  return <BlogPageClient posts={posts} />;
}
