import { NextResponse, type NextRequest } from 'next/server';
import { isAuthorizedCronRequest } from '@/lib/cron-auth';
import { isDemoModeEnabled } from '@/lib/demo/config';
import { resetDemoData } from '@/lib/demo/reset';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Nightly job (see vercel.json) that clears what visitors did in the demo and refreshes its dates. */
export async function GET(req: NextRequest) {
  if (!isAuthorizedCronRequest(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!isDemoModeEnabled()) return NextResponse.json({ skipped: 'demo mode is off' });

  try {
    return NextResponse.json(await resetDemoData());
  } catch (error) {
    console.error('[cron] demo reset failed:', error);
    return NextResponse.json({ error: 'reset_failed' }, { status: 500 });
  }
}
