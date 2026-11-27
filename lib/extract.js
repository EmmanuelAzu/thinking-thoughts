import mammoth from 'mammoth';

// Returns { html, text } from an uploaded File (.docx, .md, .txt).
export async function extractFile(file) {
  const name = (file.name || '').toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());
  if (name.endsWith('.docx')) {
    const [{ value: html }, { value: text }] = await Promise.all([
      mammoth.convertToHtml({ buffer }),
      mammoth.extractRawText({ buffer }),
    ]);
    return { html, text };
  }
  if (name.endsWith('.doc')) {
    throw new Error('Old .doc files are not supported. In Word, use File → Save As → .docx.');
  }
  return { html: null, text: buffer.toString('utf8') };
}
