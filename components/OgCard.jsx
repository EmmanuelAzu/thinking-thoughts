// Shared JSX for Open Graph share images (rendered by next/og, so inline styles + flex only).
function Mark({ size }) {
  const u = size / 64;
  const r = (x, y, w, h, key) => (
    <div key={key} style={{ position: 'absolute', left: x * u, top: y * u, width: w * u, height: h * u, background: '#000' }} />
  );
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size, background: '#fff' }}>
      {r(12, 10, 6, 42, 'a')}
      {r(6, 20, 18, 6, 'b')}
      {r(34, 10, 6, 42, 'c')}
      {r(28, 20, 18, 6, 'd')}
      {r(49, 44, 9, 8, 'e')}
    </div>
  );
}

export default function OgCard({ title, subtitle, meta }) {
  const glyphs = '0110100111010010';
  const rows = Array.from({ length: 9 }, (_, i) =>
    Array.from({ length: 46 }, (_, j) => glyphs[(i * 7 + j * 13) % glyphs.length]).join(' '),
  );
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#000', color: '#fff' }}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', opacity: 0.12, fontSize: 22, lineHeight: 2.6, padding: 20 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ display: 'flex' }}>
            {r}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, width: '100%', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Mark size={64} />
          <div style={{ display: 'flex', fontSize: 28, letterSpacing: 2 }}>thinking_thoughts</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', fontSize: title.length > 60 ? 58 : 72, fontWeight: 700, lineHeight: 1.08, maxWidth: 1000 }}>{title}</div>
          {subtitle && <div style={{ display: 'flex', fontSize: 30, color: '#bdbdbd', maxWidth: 980 }}>{subtitle}</div>}
        </div>
        <div style={{ display: 'flex', fontSize: 24, color: '#9a9a9a' }}>{meta}</div>
      </div>
    </div>
  );
}
