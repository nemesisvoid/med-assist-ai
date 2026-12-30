import { greet } from '@/lib/utils';

type DashboardCardTypeProps = {
  username: string;
  /** When the next visit is, e.g. "today at 3:30 PM". Left out when there is none. */
  nextVisit?: string;
};

const DashboardCard = ({ username, nextVisit }: DashboardCardTypeProps) => {
  return (
    <div className='dashboard-card-gradient px-6 py-5 min-h-38 rounded-xl'>
      <div className='flex flex-col gap-2'>
        <p className='text-base text-text-soft'>{greet()},</p>
        <p className='text-white text-2xl font-semibold'>{username}</p>
        {nextVisit && <p className='text-sm text-white/75'>Your next appointment is {nextVisit}</p>}
      </div>
    </div>
  );
};

export default DashboardCard;
