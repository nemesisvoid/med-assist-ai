'use client';

import { toast } from 'sonner';

import DemoRoleButtons from '@/components/demo/demo-role-buttons';
import type { AppRole } from '@/routes';

/** Shown above every page for demo accounts: a privacy warning and a role switcher. */
export default function DemoBanner({ role }: { role: AppRole }) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-slate-900 px-4 py-2 text-white sm:px-8'>
      <p className='text-[13px]'>Shared demo, reset every night. Don’t enter real personal or health details.</p>
      <DemoRoleButtons
        current={role}
        onError={message => message && toast.error(message)}
        className='flex gap-1'
        buttonClassName='h-9 gap-1.5 rounded-lg px-3 text-[13px] text-slate-300 enabled:hover:bg-white/10 enabled:hover:text-white aria-[current]:bg-white aria-[current]:text-slate-900'
      />
    </div>
  );
}
