/** Creates or resets the demo accounts and their data: `npm run demo:reset`. */
import { prisma } from '@/lib/prisma';
import { resetDemoData } from '@/lib/demo/reset';

resetDemoData()
  .then(result => console.log(`Demo ready: ${result.users} users, ${result.appointments} appointments, ${result.messages} messages.`))
  .catch(error => {
    // P2021 / P2022: a table or column is missing, so this database is behind the migrations.
    const isBehind = error?.code === 'P2021' || error?.code === 'P2022';
    if (isBehind) console.error('This database is missing the latest migrations. Run "npx prisma migrate deploy", then try again. Nothing was changed.');
    else console.error('Demo reset failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect().then(() => process.exit()));
