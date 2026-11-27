import { isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({
    admin: await isAdmin(),
    configured: !!process.env.ADMIN_PASSWORD,
    storage: !!process.env.BLOB_READ_WRITE_TOKEN,
  });
}
