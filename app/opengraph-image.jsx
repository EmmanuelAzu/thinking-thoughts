import { ImageResponse } from 'next/og';
import OgCard from '@/components/OgCard';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Thinking Thoughts — by Emmanuel A.';

export default function Image() {
  return new ImageResponse(
    <OgCard title="Thinking Thoughts" subtitle="Thoughts on ideas and readings from the Bible." meta="by Emmanuel A." />,
    size,
  );
}
