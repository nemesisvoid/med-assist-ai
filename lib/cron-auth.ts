import { timingSafeEqual } from 'node:crypto';

/** Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`. Anything else, or no secret set, is refused. */
export function isAuthorizedCronRequest(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const provided = Buffer.from(req.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}
