# MedAssist AI

MedAssist AI is a telehealth platform that connects patients with doctors and cuts down the paperwork in between. Patients book a visit, describe their symptoms in a short intake form, and follow the appointment from their dashboard. Before the consultation, Google Gemini reads the intake, rates the risk level and drafts a SOAP note, so the doctor already knows why the patient is there. The doctor reviews and edits that draft, adds prescriptions or a follow-up, and sends the patient a summary written in plain language. Patients and doctors can message each other in real time while an appointment is active, and the chat closes 5 days after the visit is completed. Administrators get their own console to onboard doctors, manage accounts, watch appointment volume and review an audit log of sensitive actions.

![Admin dashboard](docs/screenshots/admin-dashboard.png)

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Demo mode](#demo-mode)
- [Environment variables](#environment-variables)
- [Database & migrations](#database--migrations)
- [Security & privacy](#security--privacy)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Known limitations & roadmap](#known-limitations--roadmap)

---

## Features

### Patients
- **Self-service booking** in five steps (visit type → doctor → date & time → details → confirm), with protection against duplicate active bookings with the same doctor.
- **Pre-visit intake form** (chief complaint, symptoms, pain score, allergies, medications) that feeds AI triage.
- **Appointment journey tracker** from intake through to a completed visit.
- **Visit summaries** written for patients, plus diagnosis, treatment plan and prescriptions.
- **Notifications** and **real-time messaging** with the assigned doctor, including **image and file attachments** (photos, PDFs, Word and text files up to 10 MB).
- **In person or video**: patients choose how they'd like to be seen when booking (only the visit types the clinic offers). In-person appointments show the clinic's address, map and arrival instructions; video consultations put "Join video call" first.
- **Video consultations** with their clinician from the appointment page or chat, with a camera and microphone check before joining.

### Clinicians (doctors and therapists)

Clinicians are either **doctors** (shown as "Dr. Name") or **therapists** (shown with their credentials, e.g. "Jane Doe, LMFT"). Patients can filter by type when booking. For therapy sessions, the AI triage, SOAP draft and patient summary use mental-health-specific guidance (self-harm and safety screening, therapy progress notes, "your therapist" wording); everything else works the same for both.

- **Visit type**: clinicians can switch an appointment between in person and video (the patient is notified). If AI triage rates a video booking as high priority, the clinician is alerted to consider seeing the patient in person.
- **Clinical dashboard** with the next appointment, a calendar, an appointment volume chart and recent patients.
- **AI workflow insights** on every appointment: suggested risk level, priority, a triage summary and recommendations.
- **AI SOAP drafts** (Subjective, Objective, Assessment, Plan) that can be applied, edited and saved as the clinical note.
- **Prescriptions, follow-up planning** and an AI-generated plain-language summary for the patient.
- **Full patient record** with the care timeline and prescription history, available only to doctors assigned to that patient.

### Administrators
- **Platform dashboard**: patient growth, active doctors, 30-day appointment volume with period-over-period change, completion rate, tiles for high-risk, unassigned and suspended items that need attention, the status pipeline, doctor workload and recent activity.
- **User management**: search by name, email or MRN; filter by role and status; change roles; suspend and reactivate accounts with a recorded reason; sign a user out of every device.
- **Admin onboarding**: invite another administrator by email. Like doctors, they set their own password through a single-use link. The last active administrator can't be demoted or suspended.
- **Clinician onboarding**: invite a doctor or therapist by email. They set their own password through a single-use link, so admins never handle credentials. Admins can also set availability and resend invites.
- **Appointment oversight**: filter by status, priority, risk and assignment; assign or reassign doctors; cancel visits with notifications to every party.
- **Audit log**: a filterable, paginated history of sign-ins, account changes, admin actions and patient-record access.
- **Clinic settings**: the clinic's name, contact details and address (with map link and arrival instructions for in-person visits), opening hours and timezone (booking only offers slots within opening hours, enforced on the server too), which visit types are offered, and the emergency number shown to patients. Every change is audit-logged.

### Authentication
- Email and password sign-up with **email verification** (auto sign-in after verifying, resend with a cooldown).
- **Forgot / reset password** with single-use, one-hour tokens. A reset signs the user out on every device.
- **Google sign-in**, shown only when OAuth credentials are configured.
- **Role-based routing** for `PATIENT`, `DOCTOR` and `ADMIN`, with safe `next=` redirects (no open redirects).
- **Rate limiting** on sign-in, sign-up, password reset and verification endpoints.

---

## Screenshots

### Patient

| Dashboard | Booking flow |
|---|---|
| ![Patient dashboard](docs/screenshots/patient-dashboard.png) | ![Book an appointment](docs/screenshots/patient-book-appointment.png) |

| Visit summary, diagnosis & prescriptions |
|---|
| ![Visit summary](docs/screenshots/patient-visit-summary.png) |

### Doctor

| Clinical dashboard | Patient record |
|---|---|
| ![Doctor dashboard](docs/screenshots/doctor-dashboard.png) | ![Patient record](docs/screenshots/doctor-patient-record.png) |

| Intake review | AI triage & SOAP draft |
|---|---|
| ![Intake review](docs/screenshots/doctor-ai-insights.png) | ![AI SOAP draft](docs/screenshots/doctor-soap-draft.png) |

| Real-time messaging |
|---|
| ![Messaging](docs/screenshots/doctor-messages.png) |

### Administrator

| User management | Doctor onboarding & availability |
|---|---|
| ![Users](docs/screenshots/admin-users.png) | ![Doctors](docs/screenshots/admin-doctors.png) |

| Audit log | Mobile |
|---|---|
| ![Audit log](docs/screenshots/admin-audit-log.png) | <img src="docs/screenshots/mobile-admin-dashboard.png" alt="Admin dashboard on mobile" width="260" /> |

### Sign in

![Sign in](docs/screenshots/auth-login.png)

> Screenshots use test data. No real patient information is shown.

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions, Turbopack) |
| Language | TypeScript 5 |
| UI | React 19, [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com), Lucide & Hugeicons |
| Forms & validation | React Hook Form, [Zod 4](https://zod.dev) |
| Charts & calendar | [Recharts 3](https://recharts.org), [FullCalendar 6](https://fullcalendar.io) |
| Auth | [Better Auth 1.6](https://www.better-auth.com) (email/password, email verification, password reset, Google OAuth, rate limiting) |
| Database | PostgreSQL ([Neon](https://neon.tech)) via [Prisma 7](https://www.prisma.io) and the `@prisma/adapter-pg` driver adapter |
| AI | Google Gemini via [`@google/genai`](https://www.npmjs.com/package/@google/genai) (risk analysis, SOAP drafts, patient summaries) |
| Real-time | [Socket.IO 4](https://socket.io) (standalone server in `server.ts`) |
| File storage | [Cloudflare R2](https://developers.cloudflare.com/r2/) (private bucket, S3 API via `@aws-sdk/client-s3`) for chat attachments |
| Video | [LiveKit](https://livekit.io) (`livekit-server-sdk` for room passes, `@livekit/components-react` for the call UI) |
| Email | [Resend](https://resend.com) REST API or any SMTP server via [Nodemailer](https://nodemailer.com) (console output in development) |
| Notifications UI | Sonner toasts |
| Dates | date-fns 4 |

---

## Architecture

```
┌──────────────────────────────┐         ┌───────────────────────────┐
│ Next.js app (:3000)          │         │ Socket.IO server (:3001)  │
│  • App Router pages (RSC)    │◀──ws───▶│  server.ts                │
│  • Server Actions (actions/) │         │  presence, rooms, message │
│  • proxy.ts (route guard)    │         │  persistence              │
│  • /api/auth/* (Better Auth) │         └─────────────┬─────────────┘
└──────────────┬───────────────┘                       │
               │ Prisma (adapter-pg)                   │ Prisma
               ▼                                       ▼
        ┌──────────────────────────────────────────────────┐
        │ PostgreSQL (Neon)                                │
        └──────────────────────────────────────────────────┘
               │
               ├─▶ Google Gemini (triage, SOAP drafts, summaries)
               └─▶ Resend or SMTP (verification, reset, staff invites)
```

- **Route protection.** `proxy.ts` checks the session and role on every request. Users who are signed in but on the wrong area are sent to their own dashboard, and users who are signed out are sent to `/auth/login?next=…`.
- **Defence in depth.** Server actions are public endpoints, so every admin mutation calls `requireAdmin()` again (`lib/authz.ts`). Admin read queries live in `lib/data/` as plain server functions, not `'use server'` actions, so they can't be called from the client.
- **Auth hooks.** Better Auth database hooks enforce account suspension at session creation, which covers password, OAuth and verification sign-ins. The same hooks write audit events.

---

## Getting started

### Prerequisites
- Node.js 20+ (developed on Node 24)
- A PostgreSQL database. A free [Neon](https://neon.tech) project works, as does local Postgres or `npx prisma dev`.
- Optional: a Google Gemini API key for the AI features.

### 1. Install

```bash
git clone <your-fork-url> med-assist-ai
cd med-assist-ai
npm install
```

### 2. Configure the environment

```bash
cp .env.example .env
```

Fill in at least `DATABASE_URL` and `BETTER_AUTH_SECRET` (generate one with `openssl rand -base64 32`). See [Environment variables](#environment-variables) for the rest.

### 3. Create the database schema

```bash
npx prisma migrate deploy
```

### 4. Create the first administrator

Admin accounts can't be created through public sign-up. On a new database, sign up through the app with the account you want to use, verify its email, then promote it once with SQL (for example in the Neon SQL editor):

```sql
UPDATE "user" SET role = 'ADMIN' WHERE email = 'you@example.com';
```

Sign out and back in. From then on, invite other administrators and doctors from the admin console (**Users → Invite admin / Invite doctor**), so this SQL step is only needed once per database.

### 5. Run

```bash
npm run dev      # Next.js app  → http://localhost:3000
npm run socket   # Socket.IO server for real-time chat → :3001 (SOCKET_PORT)
```

In development, verification, password-reset and invite emails are **printed to the terminal** running `npm run dev` unless an email provider (Resend or SMTP) is configured. Open the link from there to complete the flow.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Generates the Prisma client and starts Next.js in development mode |
| `npm run socket` | Starts the standalone Socket.IO server (`server.ts`) |
| `npm run build` | Generates the Prisma client and builds for production |
| `npm run start` | Serves the production build |
| `npm run lint` | Runs ESLint |
| `npm run demo:reset` | Creates the demo accounts and data, or resets them |

---

## Demo mode

Demo mode adds **Patient**, **Doctor** and **Admin** buttons to the sign-in page. Each opens a shared demo account in one click, and a bar at the top of the app switches between them.

1. Apply the migrations: `npx prisma migrate deploy`.
2. Create the demo accounts and data: `npm run demo:reset`. It uses the database in `DATABASE_URL`.
3. Set `DEMO_MODE=true` and `CRON_SECRET` on the app. `vercel.json` schedules a nightly reset that clears what visitors did and moves the appointment dates forward.

How it stays safe next to real accounts:

- **Separate data.** Demo accounts are marked with `User.isDemo`. The demo admin sees only demo records, real admins see only real ones, and patients can only book clinicians on their own side.
- **No passwords.** The demo accounts have none, so there is nothing to leak or change. Their profile, sessions and sign-in methods can't be edited through the auth API.
- **Limited admin.** The demo admin can assign and cancel demo appointments and change demo clinicians' availability. New admin actions are blocked for it unless they opt in with `allowDemo` (`actions/admin.action.ts`).
- **Turned off in the demo:** video calls, file sharing, invitations and clinic settings. AI requests are capped at 30 a day across all visitors (`lib/demo/ai-limit.ts`).

To change the demo people or appointments, edit `lib/demo/dataset.ts` and run `npm run demo:reset` again.

---

## Environment variables

All variables are documented in [`.env.example`](.env.example).

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | ✅ | Secret for signing sessions and tokens |
| `BETTER_AUTH_URL` | ✅ | Public URL of the app (auth callbacks, email links) |
| `NEXT_PUBLIC_APP_URL` | ✅ | Same as above, exposed to the browser |
| `GEMINI_API_KEY` | For AI features | Google Gemini key for triage, SOAP drafts and summaries |
| `EMAIL_FROM` | ✅ in production | Sender address. With Gmail SMTP it must match `SMTP_USER` (defaults to it when empty) |
| `RESEND_API_KEY` | One email provider in production | Resend delivery. Needs a domain verified in Resend |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | One email provider in production | SMTP delivery via Nodemailer, e.g. Gmail with an app password. Used when Resend isn't configured |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional | Enables "Continue with Google". Redirect URI: `{BETTER_AUTH_URL}/api/auth/callback/google` |
| `NEXT_PUBLIC_SOCKET_URL`, `SOCKET_PORT` | For chat | Where the Socket.IO server listens (hosts like Render set `PORT`, which takes precedence) |
| `SOCKET_AUTH_SECRET` | For chat | Signs chat connection tokens. Must be the **same value** on the Next.js app and the socket server |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | For chat attachments | Private Cloudflare R2 bucket for files shared in chat. App only; see [Deployment](#deployment) |
| `CRON_SECRET` | For chat attachments and demo mode | Authorises the daily jobs: deleting uploads that were never sent, and resetting the demo |
| `DEMO_MODE` | Optional | Set to `true` to offer the demo accounts on the sign-in page. See [Demo mode](#demo-mode) |
| `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL` | For video calls | LiveKit Cloud project keys and `wss://` URL (`NEXT_PUBLIC_LIVEKIT_URL` is also accepted). App only |
| `EMAIL_TRANSPORT` | Local testing only | Set to `console` to print emails even in a production build. Never set this on a real deployment |

---

## Database & migrations

- The schema lives in [`prisma/schema.prisma`](prisma/schema.prisma), and the Prisma client is generated into `generated/prisma`.
- **Always change the schema through migrations** (`npx prisma migrate dev --name <change>` locally, `npx prisma migrate deploy` in CI or production). Avoid `prisma db push` against shared databases: it bypasses migration history and can drop columns or tables that aren't in the schema.
- **Databases that predate the admin console.** If yours received an earlier admin schema through `db push` (legacy `audit_log`, `AdminProfile`, `doctor_invitation`), don't push. Run the non-destructive reconcile script instead. It archives the old audit log as `audit_log_legacy`, keeps every row and leaves the other tables untouched:

  ```bash
  npx prisma db execute --file prisma/manual/reconcile-legacy-admin-schema.sql
  npx prisma migrate resolve --applied 20260621003937_messaging_architecture_overhaul
  npx prisma migrate resolve --applied 20261115140000_admin_console_and_audit_log
  npx prisma migrate deploy
  ```

---

## Security & privacy

MedAssist AI is built with HIPAA-conscious patterns. Real deployments still need the organisational, contractual (BAA) and infrastructure controls that HIPAA requires; code alone doesn't make an application compliant.

- **Role-based access control** at three layers: the proxy for routes, `requireAdmin()` for admin actions, and assignment checks for clinician access to patient records.
- **Audit controls** (45 CFR §164.312(b)): sign-ups, sign-ins, password resets, every admin mutation and every doctor view of a full patient record are written to `audit_log` with the actor, IP address and device. Entries never contain clinical content.
- **Minimum necessary.** Admin screens show account and operational data only. Intake forms, symptoms, SOAP notes and prescriptions are never selected in admin queries.
- **Account security**: required email verification, single-use one-hour reset links, sign-out everywhere on password reset or suspension, rate-limited auth endpoints, and server-assigned roles (clients can't set a role).
- **Credential hygiene.** Staff accounts are created without a password, and the invitee chooses one through an emailed link.
- **Private attachments.** Chat files live in a private bucket under random keys. Browsers upload with 5-minute signed URLs bound to one file's type and size, and every download goes through `/api/attachments/[id]`, which checks the viewer is in the conversation before redirecting to a 60-second signed link. Admins can't open attachments.
  - Photos are re-encoded in the browser before upload, which strips hidden EXIF metadata such as GPS location.
  - Every attachment view is written to the audit log (without the file name, which can itself reveal health information).
  - Uploads that are never sent are deleted after 24 hours.
  - Senders can delete a message, including its files, within 15 minutes of sending; the deletion is audit-logged. After that the message is part of the care record and is kept, since medical records have legal retention periods.
- **Video calls.** One LiveKit room per appointment. Room passes are signed on the server only for the appointment's patient and assigned clinician, expire after an hour, and every join is audit-logged. Calls aren't recorded, and the in-call chat is disabled so conversations stay in the saved, audited chat.

---

## Project structure

```
app/
  (auth)/auth/          login, signup redirect, forgot/reset password, post-auth callback
  (patient)/patient/    patient dashboard, booking, appointments, messages, notifications, profile
  (doctor)/doctor/      clinical dashboard, appointments, patient records, messages, notifications
  (admin)/admin/        dashboard, users (+ detail), doctors, appointments, audit log
  api/auth/[...all]/    Better Auth handler
actions/                Server Actions (patient, doctor, admin, messaging, notifications)
components/
  admin/                admin console components (tables, filters, dialogs, charts)
  auth/                 auth layout and form primitives
  doctor/ patient/ messages/
  ui/                   shadcn/ui primitives
lib/
  demo/                 demo mode: sign-in plugin, dataset, nightly reset, AI cap
  auth.ts               Better Auth configuration (+ hooks for suspension and audit)
  authz.ts              requireAdmin guards
  audit.ts              audit log writer
  data/admin.ts         admin read queries (not client-callable)
  email.ts              email transport and templates
prisma/
  schema.prisma, migrations/, manual/
proxy.ts                route protection and role-based redirects
routes.ts               route groups and post-login redirect helpers
server.ts               Socket.IO server
validations/ schema/    Zod schemas
```

---

## Deployment

The app targets **Vercel + Neon**:

1. Create a Neon database and set `DATABASE_URL` in the Vercel project.
2. Set the remaining variables from `.env.example`. Variables marked **Sensitive** in Vercel can't be read back later, so keep a copy in your secret manager.
3. Run migrations as part of your release (`npx prisma migrate deploy`).
4. Configure email: either Resend (`RESEND_API_KEY`, `EMAIL_FROM` on a verified domain) or SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`; Gmail with an app password works). In production, the app refuses to silently skip auth emails.
5. Deploy the Socket.IO server (`server.ts`) to a host that supports long-lived WebSocket connections (build: `npm install && npx prisma generate`, start: `npm run socket`). Give it `DATABASE_URL`, `NEXT_PUBLIC_APP_URL` (your app's URL, used for CORS) and `SOCKET_AUTH_SECRET`, then point `NEXT_PUBLIC_SOCKET_URL` on the app at it. The same `SOCKET_AUTH_SECRET` must be set on the app: the browser fetches a short-lived signed token from `/api/socket-token` and the socket server rejects connections without a valid one.
6. Set up chat attachments (optional; chat works without it):
   1. In Cloudflare, go to **R2** and create a bucket (keep public access **off**).
   2. **R2 → Manage API tokens → Create API token** with *Object Read & Write* on that bucket. Copy the access key ID, secret access key and your account ID.
   3. In the bucket's **Settings → CORS policy**, allow uploads from your app:
      ```json
      [{ "AllowedOrigins": ["https://your-app.vercel.app"], "AllowedMethods": ["PUT", "GET"], "AllowedHeaders": ["content-type"], "MaxAgeSeconds": 3600 }]
      ```
   4. Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET` on the app (Vercel) and redeploy.
   5. Set `CRON_SECRET` on Vercel. `vercel.json` schedules a daily job that deletes uploads never sent within 24 hours; Vercel authenticates it with this secret.
7. Set up video calls (optional): create a project at [LiveKit Cloud](https://cloud.livekit.io), then under **Settings → Keys** create an API key. Set `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` and `LIVEKIT_URL` (the project's `wss://…livekit.cloud` URL) on Vercel and redeploy. Each appointment gets its own room; passes are issued only to that appointment's patient and assigned clinician, last one hour, and every join is audit-logged. Calls are not recorded.

---

## Known limitations & roadmap

- **No automated tests yet.** Next up: unit tests for the server actions and Playwright end-to-end tests for auth, booking, messaging and admin flows, run in CI.
- **Rate limiting** uses Better Auth's in-memory store, which only works on a single instance. Use Redis or database storage when scaling horizontally.
- **Audit log hardening**: write-once storage or a revoked `UPDATE`/`DELETE` grant, a retention policy, and alerting on unusual record access.
- **Planned**: profile and password settings for signed-in users, MFA for clinicians and admins, and bulk actions in the admin console.
