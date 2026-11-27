import crypto from 'crypto';
import { cookies } from 'next/headers';

const ADMIN_COOKIE = 'tt_admin';
const VID_COOKIE = 'tt_vid';
const cookieOpts = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' };

function adminToken() {
  return crypto
    .createHmac('sha256', `${process.env.ADMIN_PASSWORD || ''}::${process.env.SESSION_SECRET || ''}`)
    .update('thinking-thoughts-admin')
    .digest('hex');
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function checkPassword(p) {
  if (!process.env.ADMIN_PASSWORD) return false;
  return safeEqual(p || '', process.env.ADMIN_PASSWORD);
}

export async function isAdmin() {
  if (!process.env.ADMIN_PASSWORD) return false;
  const v = (await cookies()).get(ADMIN_COOKIE)?.value;
  return !!v && safeEqual(v, adminToken());
}

export async function setAdmin() {
  (await cookies()).set(ADMIN_COOKIE, adminToken(), { ...cookieOpts, maxAge: 60 * 60 * 24 * 30 });
}

export async function clearAdmin() {
  (await cookies()).delete(ADMIN_COOKIE);
}

// Anonymous visitor id so each reader can like a post once.
export async function getVisitorId(create = false) {
  const jar = await cookies();
  const v = jar.get(VID_COOKIE)?.value;
  if (v && /^[a-f0-9]{24}$/.test(v)) return v;
  if (!create) return null;
  const id = crypto.randomBytes(12).toString('hex');
  jar.set(VID_COOKIE, id, { ...cookieOpts, maxAge: 60 * 60 * 24 * 365 * 2 });
  return id;
}
