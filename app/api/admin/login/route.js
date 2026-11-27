import { checkPassword, setAdmin } from '@/lib/auth';

export async function POST(req) {
  let password = '';
  try {
    ({ password } = await req.json());
  } catch {}
  await new Promise((r) => setTimeout(r, 400)); // slow down guessing
  if (!checkPassword(password)) return Response.json({ error: 'Wrong password' }, { status: 401 });
  await setAdmin();
  return Response.json({ ok: true });
}
