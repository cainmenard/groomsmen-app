# Groomsmen HQ

A small, invite-only web app so six groomsmen can see what they're on the hook
for, mark it done, confirm the tasks that matter, and get nudged by email + SMS
before things are due — with one admin dashboard for the groom.

Wedding day: **Saturday, September 26, 2026.** Full requirements live in
[`SPEC.md`](./SPEC.md).

---

## Stack, and why

Everything below sits on **one push-to-deploy host (Vercel)** with a free or
near-free tier, chosen so a non-developer can run and maintain it cheaply.

| Concern | Choice | Why |
|---|---|---|
| Framework | **Next.js 15** (App Router, TypeScript, React) | One codebase for the UI, the API routes, and the cron endpoint. Responsive web out of the box. |
| Hosting | **Vercel** (Hobby / free) | Push to GitHub → auto-deploy. No servers to run. A preview URL per PR. |
| Database | **Neon Postgres** | A real relational DB (the data model in SPEC.md §6 is relational), serverless, generous free tier, no idle cost. |
| ORM / migrations / seed | **Prisma** | Type-safe schema mirrors §6; `prisma db seed` loads the real §11 seed data. |
| Auth (magic link) | **Auth.js v5 (NextAuth)** | Built-in passwordless email login, 30-day sessions, no public signup. |
| Transactional email | **Resend** | Simple API, free tier (100/day, 3k/mo); sends both magic links and reminders. |
| SMS | **Twilio** | The spec's named default; cheap per-message. |
| Scheduler / cron | **Vercel Cron** | Native to the host. One daily morning job drives the whole §7 reminder schedule (7d / 2d / day-of / overdue are all day-granular). |

**How this meets SPEC.md §9:** magic-link auth (Auth.js) · relational DB (Neon
+ Prisma) · transactional email (Resend) · SMS (Twilio) · reliable cron (Vercel
Cron hitting a secret-protected `/api/cron/reminders`, made idempotent by logging
every send). Free for seven users except Twilio, which is fractions of a cent per
text plus ~$1/mo for a number.

> Phases are built one at a time (see SPEC.md §12). **This commit is Phase 0 —
> Setup:** the scaffold, DB wiring, and a deployable hello-world. Auth, the full
> data model, the task UI, calendar, and reminders arrive in Phases 1–6. Files
> like `prisma/schema.prisma` and `/api/cron/reminders` are wired but intentionally
> minimal until their phase.

---

## Third-party accounts to create

You provision these; keys go in `.env` locally and in Vercel's dashboard for
production. Never paste secrets into chat or commit them.

1. **GitHub** — hosts the repo (already set up).
2. **Vercel** — the host. Sign in with GitHub, import this repo. Deploys on push.
3. **Neon** — the Postgres database. Easiest path: from the Vercel dashboard,
   **Storage → Create → Postgres**, which provisions Neon and injects the
   connection strings automatically. (Or create a project directly at
   [neon.tech](https://neon.tech).)
4. **Resend** — transactional email. [resend.com](https://resend.com) → API Keys.
   Verify a sending domain, or use their onboarding domain for testing.
5. **Twilio** — SMS. [console.twilio.com](https://console.twilio.com). Buy one
   phone number and copy the Account SID + Auth Token.

## Environment variables

Every key is documented with a source comment in
[`.env.example`](./.env.example). Copy it and fill in real values:

```bash
cp .env.example .env
```

| Var | Where it comes from |
|---|---|
| `APP_URL` | Your app's base URL (`http://localhost:3000` locally; the Vercel URL in prod). |
| `AUTH_SECRET` | Generate: `npx auth secret` (or `openssl rand -base64 32`). |
| `DATABASE_URL` | Neon pooled connection string. |
| `DIRECT_URL` | Neon direct (non-pooled) string, used by Prisma migrations. |
| `RESEND_API_KEY` | Resend → API Keys. |
| `EMAIL_FROM` | A from-address on a domain verified in Resend. |
| `TWILIO_ACCOUNT_SID` | Twilio console. |
| `TWILIO_AUTH_TOKEN` | Twilio console. |
| `TWILIO_FROM_NUMBER` | Your Twilio number, E.164 (e.g. `+15551234567`). |
| `CRON_SECRET` | Random string (`openssl rand -hex 32`); protects the reminders cron. |

---

## Running locally

Requires **Node 20+** (developed on Node 22).

```bash
npm install          # install deps (runs `prisma generate`)
cp .env.example .env # then fill in values
npm run dev          # http://localhost:3000
```

Health check: [`/api/health`](http://localhost:3000/api/health) returns JSON and
reports whether the database is configured.

### Useful scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server. |
| `npm run build` | Production build (runs `prisma generate` first). |
| `npm run db:push` | Push the Prisma schema to the database (no migration history). |
| `npm run db:migrate` | Create/apply a migration. |
| `npm run db:seed` | Load seed data (SPEC.md §11) — wired up in Phase 1. |
| `npm run db:studio` | Open Prisma Studio to browse the DB. |

---

## Deploying

1. Push to GitHub (this branch).
2. In Vercel, **Add New → Project** and import the repo.
3. Add the environment variables above under **Settings → Environment Variables**.
4. Deploy. Vercel picks up `vercel.json`, including the daily reminders cron.

The reminders cron is defined in [`vercel.json`](./vercel.json) and runs once
each morning against `/api/cron/reminders`. The full send logic lands in Phase 5.
