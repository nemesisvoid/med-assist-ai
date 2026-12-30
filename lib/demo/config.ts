/**
 * Demo mode: public accounts anyone can open from the sign-in page, without a password.
 * Plain module (no server-only imports), so client components can use it too.
 *
 * Demo accounts live in the same database as real ones, marked with `User.isDemo`.
 * The rule everywhere is that the two never mix: a demo account only sees demo
 * records, and a real account only sees real ones.
 */

import type { AppRole } from '@/routes';

/** The account behind each button on the sign-in page. */
export const DEMO_LOGIN_IDS: Record<AppRole, string> = {
  PATIENT: 'demo-patient',
  DOCTOR: 'demo-doctor',
  ADMIN: 'demo-admin',
};

export const DEMO_SIGN_IN_PATH = '/sign-in/demo';

export const DEMO_BLOCKED_MESSAGE = 'This is turned off in the demo.';

/** Server-only setting. Without it the buttons are hidden and demo sign-in is refused. */
export const isDemoModeEnabled = () => process.env.DEMO_MODE === 'true';

export const isDemoUser = (user: { isDemo?: boolean | null } | null | undefined): boolean => user?.isDemo === true;
