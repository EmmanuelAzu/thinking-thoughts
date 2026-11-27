// The mark: two lowercase "t"s drawn as crosses, followed by a terminal cursor.
// tt + cursor = thinking thoughts, typed out; the t's double as crosses.
export default function LogoMark({ size = 32, invert = false, blink = true, className = '' }) {
  const bg = invert ? '#ffffff' : '#000000';
  const fg = invert ? '#000000' : '#ffffff';
  return (
    <svg
      className={`logomark ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Thinking Thoughts"
    >
      <rect width="64" height="64" fill={bg} />
      <rect x="12" y="10" width="6" height="42" fill={fg} />
      <rect x="6" y="20" width="18" height="6" fill={fg} />
      <rect x="34" y="10" width="6" height="42" fill={fg} />
      <rect x="28" y="20" width="18" height="6" fill={fg} />
      <rect className={blink ? 'blink' : ''} x="49" y="44" width="9" height="8" fill={fg} />
    </svg>
  );
}
