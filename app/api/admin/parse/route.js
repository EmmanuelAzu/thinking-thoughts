import { isAdmin } from '@/lib/auth';
import { extractFile } from '@/lib/extract';
import { htmlToRaw, textToRaw, structureBasic, normalize } from '@/lib/structure';
import { structureWithAI } from '@/lib/ai';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function POST(req) {
  if (!(await isAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const form = await req.formData();
  const file = form.get('file');
  const pasted = String(form.get('text') || '');
  const useAi = form.get('ai') !== 'off';

  let html = null;
  let text = pasted;
  try {
    if (file && typeof file !== 'string' && file.size > 0) {
      if (file.size > 4 * 1024 * 1024) return Response.json({ error: 'File is larger than 4 MB' }, { status: 413 });
      ({ html, text } = await extractFile(file));
    }
  } catch (e) {
    return Response.json({ error: e.message || 'Could not read that file' }, { status: 400 });
  }
  if (!text.trim()) return Response.json({ error: 'The document looks empty.' }, { status: 400 });

  let post = null;
  let engine = 'basic';
  let aiError = null;

  if (useAi) {
    try {
      // Give the model the formatted version when we have it (keeps headings/bold), else plain text.
      const source = html ? html.replace(/<img[^>]*>/gi, '') : text;
      post = await structureWithAI(source);
      engine = 'ai';
    } catch (e) {
      aiError = e?.message || 'AI unavailable';
      console.error('AI structuring failed:', aiError);
    }
  }
  if (!post) post = structureBasic(html ? htmlToRaw(html) : textToRaw(text));

  return Response.json({ post: normalize(post), engine, aiError });
}
