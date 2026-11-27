import './globals.css';
import Link from 'next/link';
import { JetBrains_Mono, Newsreader } from 'next/font/google';
import LogoMark from '@/components/LogoMark';
import { SITE, siteUrl } from '@/lib/site';

const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });
const serif = Newsreader({ subsets: ['latin'], variable: '--font-serif', display: 'swap', style: ['normal', 'italic'] });

export const metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE.name} — by ${SITE.author}`, template: `%s — ${SITE.name}` },
  description: SITE.tagline,
  openGraph: { siteName: SITE.name, type: 'website', locale: 'en_ZA' },
  twitter: { card: 'summary_large_image' },
  alternates: { types: { 'application/rss+xml': '/feed.xml' } },
};

export const viewport = { themeColor: '#000000' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${mono.variable} ${serif.variable}`}>
      <body>
        <header className="topbar">
          <Link href="/" className="brand" aria-label="Thinking Thoughts home">
            <LogoMark size={24} invert />
            <span className="mono">thinking_thoughts</span>
          </Link>
          <nav className="mono">
            <Link href="/#thoughts">./thoughts</Link>
            <a href="/feed.xml">rss</a>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="footer mono">
          <div className="wrap footer-inner">
            <span>
              <LogoMark size={14} blink={false} /> {SITE.name} · by {SITE.author}
            </span>
            <span className="mute">© {new Date().getFullYear()} · soli deo gloria</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
