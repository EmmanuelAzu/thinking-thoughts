// Scripture reference detection + safe inline formatting. Pure JS: used on server and in the admin preview.

const BOOKS = [
  'Genesis', 'Gen', 'Exodus', 'Exod', 'Ex', 'Leviticus', 'Lev', 'Numbers', 'Num', 'Deuteronomy', 'Deut',
  'Joshua', 'Josh', 'Judges', 'Judg', 'Ruth', 'Samuel', 'Sam', 'Kings', 'Kgs', 'Chronicles', 'Chron', 'Chr',
  'Ezra', 'Nehemiah', 'Neh', 'Esther', 'Esth', 'Job', 'Psalms', 'Psalm', 'Psa', 'Ps', 'Proverbs', 'Prov',
  'Ecclesiastes', 'Eccl', 'Song of Solomon', 'Song of Songs', 'Song', 'Isaiah', 'Isa', 'Jeremiah', 'Jer',
  'Lamentations', 'Lam', 'Ezekiel', 'Ezek', 'Daniel', 'Dan', 'Hosea', 'Hos', 'Joel', 'Amos', 'Obadiah', 'Obad',
  'Jonah', 'Micah', 'Mic', 'Nahum', 'Nah', 'Habakkuk', 'Hab', 'Zephaniah', 'Zeph', 'Haggai', 'Hag',
  'Zechariah', 'Zech', 'Malachi', 'Mal', 'Matthew', 'Matt', 'Mt', 'Mark', 'Mk', 'Luke', 'Lk', 'John', 'Jn',
  'Acts', 'Romans', 'Rom', 'Corinthians', 'Cor', 'Galatians', 'Gal', 'Ephesians', 'Eph', 'Philippians', 'Phil',
  'Colossians', 'Col', 'Thessalonians', 'Thess', 'Timothy', 'Tim', 'Titus', 'Philemon', 'Phlm', 'Hebrews', 'Heb',
  'James', 'Jas', 'Peter', 'Pet', 'Jude', 'Revelation', 'Rev',
].sort((a, b) => b.length - a.length);

export const REF_SOURCE =
  `(?:(?:[1-3]|I{1,3})\\s?)?(?:${BOOKS.join('|')})\\.?\\s?\\d{1,3}:\\d{1,3}(?:\\s?[-–]\\s?\\d{1,3}(?::\\d{1,3})?)?(?:,\\s?\\d{1,3}(?:[-–]\\d{1,3})?)*`;

export function findRefs(text) {
  const re = new RegExp(`\\b${REF_SOURCE}`, 'g');
  return [...String(text || '').matchAll(re)].map((m) => m[0].replace(/\s+/g, ' ').trim());
}

export function gatewayUrl(ref, version = 'NKJV') {
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}&version=${encodeURIComponent(version)}`;
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Escapes text, then applies **bold**, *italic*, line breaks and scripture links.
export function inline(text, version = 'NKJV') {
  let s = esc(text || '');
  s = s.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
  const re = new RegExp(`\\b${REF_SOURCE}`, 'g');
  s = s.replace(re, (m) => `<a class="ref" href="${esc(gatewayUrl(m, version))}" target="_blank" rel="noopener noreferrer">${m}</a>`);
  s = s.replace(/\n/g, '<br/>');
  return s;
}
