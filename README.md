# Thinking Thoughts — by Emmanuel A.

A minimalist black-and-white blog with a "matrix" feel, built for posting thoughts on ideas and Bible readings.

**Live:** https://thinking-thoughts-xi.vercel.app · **Studio:** `/admin`

Pushing to `main` deploys automatically via Vercel.

## What it does
- **Readers:** read posts, like them (one per browser), comment, and share (WhatsApp, X, Facebook, LinkedIn, copy link, native share on phones). Each post gets its own share image.
- **You (the writer):** go to `/admin`, log in, and drop a `.docx`, `.md` or `.txt` file (or paste text). It is turned into a structured post with section headings, black scripture blocks, a pull-quote, reading chips linked to Bible Gateway, reflection questions and a prayer panel. You can check the preview, edit it, and publish. You can also edit or delete posts and delete comments.
- **AI layout:** the studio uses Vercel AI Gateway (default model `anthropic/claude-sonnet-4.5`; set `AI_MODEL` to change it). If AI isn't available, it falls back to a built-in parser that keeps your document's own headings and bold text and detects verses.

## The logo
`tt` + a terminal cursor: two lowercase t's drawn as crosses (thinking thoughts, with a nod to the cross), followed by a blinking block cursor. Source: `components/LogoMark.jsx` and `app/icon.svg`.

## Stack
Next.js 15 (App Router, JavaScript) · Vercel Blob for posts, likes and comments · mammoth for .docx parsing · AI SDK for structuring.

## Environment variables (already set on Vercel)
| Key | Purpose |
|---|---|
| `ADMIN_PASSWORD` | studio login |
| `SESSION_SECRET` | signs the login cookie |
| `BLOB_READ_WRITE_TOKEN` | storage (added automatically by the Blob store) |
| `BIBLE_VERSION` | translation for verse links, default `NKJV` |
| `AI_MODEL` | optional, AI Gateway model id |
| `NEXT_PUBLIC_SITE_URL` | optional, set this if you add a custom domain |

## Run locally
```bash
npm install
vercel env pull .env.local   # or create it with the variables above
npm run dev
```
