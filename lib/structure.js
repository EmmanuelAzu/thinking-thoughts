// Turns raw writing into a structured post. Pure JS (no Node APIs) so it can be tested anywhere.
import { REF_SOURCE, findRefs } from './bible.js';

const TYPES = new Set(['paragraph', 'verse', 'quote', 'pullquote', 'list']);
const str = (v, max = 5000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function slugify(s) {
  return (
    String(s || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80)
      .replace(/-+$/g, '') || 'thought'
  );
}

function plain(s) {
  return String(s || '').replace(/\*\*?/g, '');
}

// Make any structured object safe and consistent before preview / storage.
export function normalize(p = {}) {
  const sections = (Array.isArray(p.sections) ? p.sections : [])
    .map((s) => ({
      heading: str(s?.heading, 140) || null,
      blocks: (Array.isArray(s?.blocks) ? s.blocks : [])
        .map((b) => {
          const type = TYPES.has(b?.type) ? b.type : 'paragraph';
          if (type === 'list') {
            const items = (Array.isArray(b.items) ? b.items : []).map((i) => str(i, 2000)).filter(Boolean);
            return items.length ? { type, items, ordered: !!b.ordered } : null;
          }
          const text = str(b?.text, 20000);
          if (!text) return null;
          const o = { type, text };
          if (type === 'verse' || type === 'quote') {
            const r = str(b.reference, 80);
            if (r) o.reference = r;
          }
          return o;
        })
        .filter(Boolean),
    }))
    .filter((s) => s.blocks.length);

  // The site adds "— Emmanuel A." to every post, so drop a hand-typed sign-off at the end of the doc.
  const SIG = /^[\s\-—–~*_]*(by\s+)?emmanuel(\s+(a\.?|azubuike))?[\s.*_]*$/i;

  // The title and subtitle already show in the post header, so drop the document's own title block
  // (title / subtitle / author lines) if it was carried into the top of the body.
  const key = (s) => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const tKey = key(p.title);
  const sKey = key(p.subtitle);
  const isHeaderDup = (b) => {
    if (b.type !== 'paragraph' && b.type !== 'pullquote') return false;
    const x = key(b.text);
    if (!x) return false;
    if (x === tKey || SIG.test(b.text)) return true;
    return !!sKey && x.length <= sKey.length + 40 && (x === sKey || x.startsWith(sKey) || sKey.startsWith(x));
  };
  const firstSec = sections[0];
  if (firstSec) {
    if (firstSec.heading && key(firstSec.heading) === tKey) firstSec.heading = null;
    while (firstSec.blocks.length && isHeaderDup(firstSec.blocks[0])) firstSec.blocks.shift();
    if (!firstSec.blocks.length) sections.shift();
  }
  const lastSec = sections[sections.length - 1];
  if (lastSec) {
    const lastBlock = lastSec.blocks[lastSec.blocks.length - 1];
    const sigText = lastBlock?.items?.length === 1 ? lastBlock.items[0] : lastBlock?.text;
    if (sigText && SIG.test(sigText)) lastSec.blocks.pop();
    if (!lastSec.blocks.length) sections.pop();
  }

  const allText = sections
    .flatMap((s) => s.blocks.map((b) => (b.items ? b.items.join(' ') : b.text)))
    .join(' ');
  const words = allText.split(/\s+/).filter(Boolean).length;
  const firstPara = sections.flatMap((s) => s.blocks).find((b) => b.type === 'paragraph');

  const seen = new Set();
  const scripture = (Array.isArray(p.scripture) ? p.scripture : [])
    .map((x) => str(typeof x === 'string' ? x : x?.reference, 80))
    .filter((r) => r && !seen.has(r.toLowerCase()) && seen.add(r.toLowerCase()))
    .slice(0, 12)
    .map((reference) => ({ reference }));

  let excerpt = str(p.excerpt, 260);
  if (!excerpt && firstPara) {
    const t = plain(firstPara.text);
    excerpt = t.length > 220 ? t.slice(0, 217).replace(/\s+\S*$/, '') + '…' : t;
  }

  return {
    title: str(p.title, 160) || 'Untitled thought',
    subtitle: str(p.subtitle, 240),
    excerpt,
    tags: (Array.isArray(p.tags) ? p.tags : [])
      .map((t) => str(t, 32).toLowerCase())
      .filter(Boolean)
      .slice(0, 6),
    scripture,
    sections,
    reflection: (Array.isArray(p.reflection) ? p.reflection : []).map((q) => str(q, 400)).filter(Boolean).slice(0, 5),
    prayer: str(p.prayer, 4000),
    readingMinutes: Math.max(1, Math.round(words / 220)),
  };
}

// ---------- basic (non-AI) structuring ----------

function decode(s) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, '&');
}

function cleanHtml(inner) {
  return decode(
    inner
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<strong>([\s\S]*?)<\/strong>/gi, '**$1**')
      .replace(/<(em|i)>([\s\S]*?)<\/\1>/gi, '*$2*')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\*\*\s*\*\*/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function htmlToRaw(html) {
  const out = [];
  const re = /<(h[1-6]|p|ul|ol|blockquote|table)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[1].toLowerCase();
    const inner = m[2];
    if (tag === 'ul' || tag === 'ol') {
      const items = [...inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((x) => cleanHtml(x[1])).filter(Boolean);
      if (items.length) out.push({ kind: 'list', items, ordered: tag === 'ol' });
    } else if (tag[0] === 'h') {
      const t = cleanHtml(inner).replace(/\*/g, '');
      if (t) out.push({ kind: 'heading', level: +tag[1], text: t });
    } else if (tag === 'blockquote') {
      const t = cleanHtml(inner);
      if (t) out.push({ kind: 'quote', text: t });
    } else if (tag === 'table') {
      const t = cleanHtml(inner.replace(/<\/(td|th)>/gi, ' | ').replace(/<\/tr>/gi, '<br>'));
      if (t) out.push({ kind: 'p', text: t });
    } else {
      // A short paragraph that is entirely bold reads as a heading in most Word docs.
      const bold = inner.match(/^\s*<strong>([^<]{1,100})<\/strong>\s*$/i);
      if (bold) out.push({ kind: 'heading', level: 2, text: decode(bold[1]).trim() });
      else {
        const t = cleanHtml(inner);
        if (t) out.push({ kind: 'p', text: t });
      }
    }
  }
  return out;
}

export function textToRaw(text) {
  const out = [];
  const chunks = String(text || '').replace(/\r/g, '').split(/\n\s*\n/);
  for (const chunk of chunks) {
    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
    let group = null; // { kind, lines }
    const close = () => {
      if (!group) return;
      if (group.kind === 'list') {
        out.push({ kind: 'list', ordered: /^\d/.test(group.lines[0]), items: group.lines.map((l) => l.replace(/^([-*•]|\d+[.)])\s+/, '')) });
      } else if (group.kind === 'quote') {
        out.push({ kind: 'quote', text: group.lines.map((l) => l.replace(/^>\s?/, '')).join('\n') });
      } else {
        out.push({ kind: 'p', text: group.lines.join(' ') });
      }
      group = null;
    };
    for (const l of lines) {
      const h = l.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        close();
        out.push({ kind: 'heading', level: h[1].length, text: h[2].trim() });
        continue;
      }
      const kind = /^([-*•]|\d+[.)])\s+/.test(l) ? 'list' : l.startsWith('>') ? 'quote' : 'p';
      if (!group || group.kind !== kind) {
        close();
        group = { kind, lines: [] };
      }
      group.lines.push(l);
    }
    close();
  }
  return out;
}

const OPEN = `["“‘']`;
const CLOSE = `["”’']`;

function asVerse(text) {
  const t = text.trim();
  let m = t.match(new RegExp(`^${OPEN}([\\s\\S]+?)${CLOSE}\\s*[,.]?\\s*[(\\[]?\\s*[-—–~]?\\s*(${REF_SOURCE})(?:\\s*\\(?[A-Z]{2,5}\\)?)?\\s*[)\\]]?\\.?$`));
  if (m) return { type: 'verse', text: m[1].trim(), reference: m[2].trim() };
  m = t.match(new RegExp(`^(${REF_SOURCE})(?:\\s*\\(?[A-Z]{2,5}\\)?)?\\s*[:\\-—–]?\\s*${OPEN}([\\s\\S]+?)${CLOSE}\\.?$`));
  if (m) return { type: 'verse', text: m[2].trim(), reference: m[1].trim() };
  return null;
}

export function structureBasic(raw) {
  const blocks = [...raw];
  let title = '';
  let subtitle = '';
  if (blocks[0]?.kind === 'heading') title = blocks.shift().text;
  else if (blocks[0]?.kind === 'p' && blocks[0].text.length <= 90 && !/[.!?]$/.test(blocks[0].text)) title = plain(blocks.shift().text);
  if (blocks[0]?.kind === 'p' && /^\*[^*].*\*$/.test(blocks[0].text) && blocks[0].text.length < 220) {
    subtitle = blocks.shift().text.replace(/^\*|\*$/g, '');
  }

  const sections = [];
  let cur = { heading: null, blocks: [] };
  const reflection = [];
  let prayer = '';
  let mode = 'normal';

  const flush = () => {
    if (cur.blocks.length) sections.push(cur);
  };

  for (const b of blocks) {
    if (b.kind === 'heading') {
      flush();
      cur = { heading: b.text, blocks: [] };
      mode = /reflect|question|ponder|selah|think about/i.test(b.text)
        ? 'reflect'
        : /prayer|let us pray|let's pray/i.test(b.text)
          ? 'prayer'
          : 'normal';
      if (mode !== 'normal') cur = { heading: null, blocks: [] };
      continue;
    }
    if (mode === 'reflect') {
      if (b.kind === 'list') reflection.push(...b.items);
      else reflection.push(b.text);
      continue;
    }
    if (mode === 'prayer') {
      prayer += (prayer ? '\n\n' : '') + (b.kind === 'list' ? b.items.join('\n') : b.text);
      continue;
    }
    if (b.kind === 'list') cur.blocks.push({ type: 'list', items: b.items, ordered: b.ordered });
    else if (b.kind === 'quote') cur.blocks.push(asVerse(b.text) || { type: 'quote', text: b.text });
    else cur.blocks.push(asVerse(b.text) || { type: 'paragraph', text: b.text });
  }
  flush();

  const everything = raw.map((b) => (b.items ? b.items.join(' ') : b.text)).join('\n');
  return { title, subtitle, sections, reflection, prayer, scripture: findRefs(everything), tags: [] };
}
