/**
 * Puts the demo back to its starting state: removes everything visitors did and
 * writes the dataset again with current dates. Run nightly by /api/cron/reset-demo,
 * or by hand with `npm run demo:reset`.
 *
 * Only rows belonging to `isDemo` accounts are touched. The three login accounts are
 * kept (not re-created), so anyone using the demo during a reset stays signed in.
 */

import { prisma } from '@/lib/prisma';
import { getClinicSettings } from '@/lib/clinic';
import { DEMO_LOGIN_IDS } from '@/lib/demo/config';
import { buildDemoDataset } from '@/lib/demo/dataset';

const DEMO_SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export async function resetDemoData() {
  const { timezone, openingHours } = await getClinicSettings();
  const data = buildDemoDataset({ timezone, openingHours });
  const loginIds = Object.values(DEMO_LOGIN_IDS);

  await prisma.$transaction(
    async tx => {
      // Two resets at once would collide on the fixed ids.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('demo-reset'))`;

      // Appointments and chats are matched by patient only. If a real patient's record ever
      // pointed at a demo clinician, the reset must fail rather than delete it.
      const ofDemoPatient = { patient: { isDemo: true } };
      const ofDemoUser = { user: { isDemo: true } };
      await tx.auditLog.deleteMany({ where: { actor: { isDemo: true } } });
      await tx.conversation.deleteMany({ where: ofDemoPatient });
      await tx.appointment.deleteMany({ where: ofDemoPatient });
      await tx.notification.deleteMany({ where: ofDemoUser });
      await tx.session.deleteMany({ where: { ...ofDemoUser, createdAt: { lt: new Date(Date.now() - DEMO_SESSION_MAX_AGE_MS) } } });
      await tx.user.deleteMany({ where: { isDemo: true, id: { notIn: loginIds } } });
      await tx.account.deleteMany({ where: ofDemoUser });
      await tx.doctorProfile.deleteMany({ where: ofDemoUser });
      await tx.patientProfile.deleteMany({ where: ofDemoUser });

      for (const user of data.users.filter(u => loginIds.includes(u.id))) {
        await tx.user.upsert({ where: { id: user.id }, create: user, update: { ...user, image: null, banned: false } });
      }
      await tx.user.createMany({ data: data.users.filter(u => !loginIds.includes(u.id)) });
      await tx.account.createMany({ data: data.accounts });
      await tx.doctorProfile.createMany({ data: data.doctorProfiles });
      await tx.patientProfile.createMany({ data: data.patientProfiles });
      await tx.appointment.createMany({ data: data.appointments });
      await tx.intakeForm.createMany({ data: data.intakeForms });
      await tx.clinicalNote.createMany({ data: data.clinicalNotes });
      await tx.prescription.createMany({ data: data.prescriptions });
      await tx.followUp.createMany({ data: data.followUps });
      await tx.conversation.createMany({ data: data.conversations });
      await tx.message.createMany({ data: data.messages });
      await tx.notification.createMany({ data: data.notifications });
      await tx.auditLog.createMany({ data: data.auditLogs });
    },
    { maxWait: 10_000, timeout: 60_000 },
  );

  return { users: data.users.length, appointments: data.appointments.length, messages: data.messages.length };
}
