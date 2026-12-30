/**
 * Better Auth plugin for the public demo accounts.
 *
 *   - POST /sign-in/demo opens a session for one of the three demo accounts.
 *     The accounts have no password, so there is nothing to leak or change.
 *   - Everything else that manages an account (name, linked logins, sessions, ...)
 *     is refused for demo users, because the accounts are shared by all visitors.
 */

import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import * as z from 'zod';

import { DEMO_BLOCKED_MESSAGE, DEMO_LOGIN_IDS, DEMO_SIGN_IN_PATH, isDemoModeEnabled, isDemoUser } from '@/lib/demo/config';

type MaybeDemoUser = { isDemo?: boolean | null; role?: string | null };

/** The only auth endpoints a signed-in demo user may call. Anything new is blocked by default. */
const isAllowedForDemo = (path: string) =>
  path === '/get-session' || path === '/sign-out' || path.startsWith('/sign-in/') || path.startsWith('/sign-up/') || path.startsWith('/callback/');

export const demoAccounts = () =>
  ({
    id: 'demo-accounts',
    endpoints: {
      signInDemo: createAuthEndpoint(
        DEMO_SIGN_IN_PATH,
        { method: 'POST', body: z.object({ role: z.enum(['PATIENT', 'DOCTOR', 'ADMIN']) }) },
        async ctx => {
          if (!isDemoModeEnabled()) throw new APIError('NOT_FOUND', { message: 'The demo is not available.', code: 'DEMO_DISABLED' });

          const { role } = ctx.body;
          const user = await ctx.context.internalAdapter.findUserById(DEMO_LOGIN_IDS[role]);
          const demo = user as (typeof user & MaybeDemoUser) | null;
          if (!user || !isDemoUser(demo) || demo?.role !== role) {
            throw new APIError('NOT_FOUND', { message: 'The demo accounts haven’t been set up yet.', code: 'DEMO_NOT_READY' });
          }

          // Switching roles: end the previous demo session instead of leaving it behind.
          const previous = await getSessionFromCtx(ctx, { disableRefresh: true });
          if (previous && isDemoUser(previous.user as MaybeDemoUser)) {
            await ctx.context.internalAdapter.deleteSession(previous.session.token);
          }

          const session = await ctx.context.internalAdapter.createSession(user.id);
          if (!session) throw new APIError('INTERNAL_SERVER_ERROR', { message: 'Could not open the demo. Please try again.' });
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ role });
        },
      ),
    },
    hooks: {
      before: [
        {
          // Server-side calls without headers (e.g. sending an invite) have no session to check.
          matcher: ctx => !!ctx.path && !!ctx.headers && !isAllowedForDemo(ctx.path),
          handler: createAuthMiddleware(async ctx => {
            const session = await getSessionFromCtx(ctx, { disableRefresh: true });
            if (isDemoUser(session?.user as MaybeDemoUser | undefined)) {
              throw new APIError('FORBIDDEN', { message: DEMO_BLOCKED_MESSAGE, code: 'DEMO_RESTRICTED' });
            }
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
