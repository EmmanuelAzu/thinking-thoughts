export const SITE = {
  name: 'Thinking Thoughts',
  author: 'Emmanuel A.',
  tagline: 'Thoughts on ideas and readings from the Bible.',
};

export function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return 'http://localhost:3000';
}

export function bibleVersion() {
  return process.env.BIBLE_VERSION || 'NKJV';
}

export function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

export const SLUG_RE = /^[a-z0-9-]{1,100}$/;
