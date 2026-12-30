'use client';

import { useState } from 'react';
import { LoaderIcon, ShieldCheckIcon, StethoscopeIcon, UserRoundIcon } from 'lucide-react';

import { authClient, getAuthErrorMessage } from '@/lib/auth.client';
import { DEMO_SIGN_IN_PATH } from '@/lib/demo/config';
import { cn } from '@/lib/utils';
import { getDashboardPath, type AppRole } from '@/routes';

const ROLES = [
  { role: 'PATIENT', label: 'Patient', icon: UserRoundIcon },
  { role: 'DOCTOR', label: 'Doctor', icon: StethoscopeIcon },
  { role: 'ADMIN', label: 'Admin', icon: ShieldCheckIcon },
] as const satisfies readonly { role: AppRole; label: string; icon: unknown }[];

type DemoRoleButtonsProps = {
  /** The role being viewed now, when used to switch between demo accounts. */
  current?: AppRole;
  onError: (message: string | undefined) => void;
  className?: string;
  buttonClassName?: string;
};

/** Opens a demo account in one click, or switches between them. */
export default function DemoRoleButtons({ current, onError, className, buttonClassName }: DemoRoleButtonsProps) {
  const [opening, setOpening] = useState<AppRole | null>(null);

  const open = async (role: AppRole) => {
    setOpening(role);
    onError(undefined);
    const { error } = await authClient.$fetch(DEMO_SIGN_IN_PATH, { method: 'POST', body: { role } });
    if (error) {
      onError(getAuthErrorMessage(error));
      setOpening(null);
      return;
    }
    // A full page load, so nothing cached for the previous account is shown.
    window.location.assign(getDashboardPath(role));
  };

  return (
    <div role='group' aria-label='Demo accounts' className={className}>
      {ROLES.map(({ role, label, icon: Icon }) => (
        <button
          key={role}
          type='button'
          onClick={() => open(role)}
          disabled={opening !== null || role === current}
          aria-busy={opening === role}
          aria-current={role === current || undefined}
          className={cn(
            'flex cursor-pointer items-center justify-center font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-default',
            opening !== null && 'opacity-70',
            buttonClassName,
          )}>
          {opening === role ? <LoaderIcon className='size-4 animate-spin' aria-hidden /> : <Icon className='size-4' aria-hidden />}
          {label}
        </button>
      ))}
    </div>
  );
}
