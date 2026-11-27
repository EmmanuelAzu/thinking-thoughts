import { ImageResponse } from 'next/og';
import OgCard from '@/components/OgCard';
import { getPost } from '@/lib/store';
import { fmtDate } from '@/lib/site';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Thinking Thoughts post';
export const revalidate = 3600;

export default async function Image({ params }) {
  const { slug } = await params;
  const post = await getPost(slug);
  const title = post?.title || 'Thinking Thoughts';
  const refs = post?.scripture?.slice(0, 3).map((s) => s.reference).join(' · ');
  const meta = post ? `by Emmanuel A. · ${fmtDate(post.publishedAt)}${refs ? ` · ${refs}` : ''}` : 'by Emmanuel A.';
  return new ImageResponse(<OgCard title={title} subtitle={post?.subtitle} meta={meta} />, size);
}
