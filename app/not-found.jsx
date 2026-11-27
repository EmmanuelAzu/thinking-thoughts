import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="wrap narrow nf">
      <p className="mono label">&gt; cat ./thought</p>
      <h1 className="post-title">404 — this thought hasn’t been thought yet.</h1>
      <p className="mono">
        <Link href="/" className="link">
          [cd ~]
        </Link>
      </p>
    </section>
  );
}
