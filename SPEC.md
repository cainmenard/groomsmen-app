# Groomsmen HQ — Build Spec for Claude Code

**Working title:** Groomsmen HQ (rename freely)
**Owner / admin:** Cain Menard
**Wedding day:** Saturday, September 26, 2026
**Purpose of this doc:** Give Claude Code everything it needs to build the app, and nothing it doesn't. This is a requirements spec, not an implementation plan. Decide the stack and the code yourself where this doc doesn't say otherwise.

---

## 1. What this is

A small web app where my six groomsmen can see what they're on the hook for, mark it done, confirm the ones that matter, and get nudged before things are due. I get one screen where I can see who's doing what and who's dragging their feet. Invite-only. Six users plus me. This does not need to scale, it needs to work and get out of the way.

## 2. Users and roles

Two roles.

**Admin (me, Cain).** Creates and assigns tasks, sees every task and every person's activity, sets due dates, gets an activity feed. One admin is enough, but build role as a field so a second admin is possible later.

**Groomsman.** Sees their own assigned tasks (and any shared/everyone tasks), updates status, adds notes, confirms tasks that require it, adds a task to their own calendar. Cannot see the admin dashboard or other people's task detail.

Invite-only. No public signup. I add people by name, email, and phone. See seed data in section 11.

## 3. Locked product decisions

These four are decided. Don't re-litigate them.

- **Stack: your call.** Pick something you build reliably and that a non-developer can deploy and maintain cheaply. It must support: passwordless magic-link auth, a relational database, transactional email, SMS, and scheduled/cron jobs for reminders. State your choice at the top of the README and why.
- **Login: magic link (passwordless).** Groomsman enters email, gets a link, clicks it, they're in. No passwords. Session should persist a good while (30 days) so they aren't re-authing constantly.
- **Calendar: add-to-calendar links.** Every task exposes an "Add to Calendar" action that generates a standard .ics file / link with the task title, description, and due date. It must work for Google, Apple, and Outlook. No OAuth, no two-way sync.
- **Reminders: email and SMS.** Automated sends before a task is due and once when it goes overdue. Email is the baseline, SMS is a second channel using the stored phone number. See section 8.

## 4. Core features and acceptance criteria

Each feature below maps to something I asked for. The acceptance criteria are the bar for "done."

### 4.1 Task list ("what they need to do and by when")
Groomsman lands on a list of their tasks sorted by due date, soonest first. Each row shows title, due date, status, and a clear overdue flag.
- Done when: a logged-in groomsman sees only their own plus shared tasks, overdue items are visually distinct, and the list is usable on a phone.

### 4.2 Data entry interfaces
Groomsman can update a task without friction: move status (Not started, In progress, Done) and add a free-text note (for example, "bought the case, it's in my garage fridge").
- Done when: status changes and notes save instantly, persist on reload, and appear in my activity feed.

### 4.3 Confirmations
Some tasks require an explicit confirmation, not just a "done" toggle. A task flagged `requires_confirmation` shows a confirmation prompt and a button. Marking it done is not enough, they have to hit confirm, and the timestamp is recorded.
- Example: "Confirm the case of Coors Light is bought and on ice."
- Done when: a confirmation-required task cannot reach a confirmed state without an explicit confirm action, and `confirmed_at` is stored and shown to me.

### 4.4 Dates
Every task has a due date. Overdue is computed from it. Admin sets and edits due dates.
- Done when: due dates drive sort order, overdue flags, and reminder scheduling.

### 4.5 Calendar integration
Per-task "Add to Calendar" producing a valid .ics with title, description, and the due date as an all-day event.
- Done when: clicking it adds the correct event in Google, Apple, and Outlook.

### 4.6 Reminders
Automated email + SMS before due and on overdue. See section 8 for timing and content.
- Done when: a scheduled job sends the right reminders on the right days, each send is logged, and nothing double-sends.

### 4.7 Logins
Magic-link auth as described in section 3.
- Done when: a groomsman with no account can be invited, log in by email link, and land on their task list.

### 4.8 Admin visibility ("allow me to see their activity")
One dashboard. Every task grouped by person with a status rollup (how many done, in progress, not started, overdue). Plus a reverse-chronological activity feed: who changed what, when, including logins, status changes, notes, confirmations, and reminder sends.
- Done when: I can answer "did Kiro confirm the cigars yet" in under five seconds from one screen.

## 5. Screens

**Groomsman**
1. Login (enter email, "check your inbox" state).
2. My Tasks (the sorted list, overdue up top or clearly flagged).
3. Task detail (description, due date, Add to Calendar, status control, note field, confirm button when required).

**Admin (me)**
4. Dashboard (all tasks by person, status rollup, overdue count).
5. Activity feed (who did what, when).
6. Task editor (create, edit, assign, set due date, toggle requires_confirmation, set confirmation prompt, set priority).
7. People (add/edit groomsman: name, email, phone, role).
8. Reminder settings (global lead times, on/off per channel). Optional in v1, sensible defaults are fine.

Responsive web only. No native app. Assume half of them open it on a phone.

## 6. Data model (light)

Shape it however your stack prefers, but cover these entities and fields.

**users**: id, name, email (unique), phone (E.164, nullable), role (admin | groomsman), created_at.

**tasks**: id, title, description, assignee_id (FK users, nullable = shared/everyone), due_date, status (not_started | in_progress | done), requires_confirmation (bool), confirmation_prompt (nullable), confirmed_at (nullable), priority (low | normal | high), created_by (FK users), created_at, updated_at.

**task_updates** (the activity log): id, task_id, user_id, action (status_change | note | confirmation | login | reminder_sent), from_status (nullable), to_status (nullable), note (nullable), created_at.

**reminders** (scheduled sends): id, task_id, channel (email | sms), scheduled_for, sent_at (nullable), status (pending | sent | failed). May be computed instead of stored if your scheduler prefers, but keep a log of what was sent.

Auth tokens: handle via your auth library or a minimal tokens table (token, email, expires_at, used_at).

## 7. Reminder timing and content

Default schedule per task, computed from due_date:
- 7 days before
- 2 days before
- Day of (morning)
- 1 day overdue (once)

Rules:
- Only send for tasks not yet done (or not yet confirmed, for confirmation-required tasks).
- Send on both channels (email + SMS) if a phone number exists, email only if it doesn't.
- Log every send in task_updates. Never double-send the same reminder for the same task/channel/date.
- Keep copy short. SMS example: "Groomsmen HQ: 'Buy cigars for the cigar bar' is due Fri Sep 12. Mark it done: [link]." Email can carry the description and the Add-to-Calendar link.

Global lead times should be easy to change in one place. Per-task overrides are a nice-to-have, not required for v1.

## 8. Non-goals and guardrails (do not build these)

Keeping scope honest so this ships:
- No payments, no money movement.
- No public signup. Invite-only, I create the users.
- No native mobile app. Responsive web is the target.
- No two-way calendar sync. Add-to-calendar links only.
- No group chat or comments between groomsmen. They have a text thread already.
- No file uploads in v1 (can revisit if someone wants to attach a receipt later).
- Don't build a settings/admin panel beyond what section 5 lists.
- Don't add analytics, feature flags, or multi-tenant anything. One wedding, seven people.

## 9. Required capabilities of whatever stack you pick

Restating so nothing gets missed: magic-link auth, relational DB, transactional email, SMS send, and a reliable scheduler/cron for the reminder job. Cheap or free tier for seven users. One-command or push-to-deploy hosting. Put every third-party account and env var you need in the README so I can provision them.

## 10. Environment / accounts I will need to set up

List whatever your choices require, but expect roughly: a database, an email-sending service, an SMS service (Twilio or equivalent), and a host. Document each key in `.env.example` with a comment on where to get it. Do not hardcode secrets.

## 11. Seed data (use this, it's real)

**Admin**
- Cain Menard, cainmenard@gmail.com, role admin.

**Groomsmen** (add phone numbers at setup, I'll supply them)
- Jacob Menard (best man), role groomsman
- Paul Dominique, role groomsman
- Kiro Samy, role groomsman
- Timothy Cazares, role groomsman
- Calum Wedgwood, role groomsman
- Bryan Martinez Rahoe, role groomsman

**Starter tasks** (assign at setup, dates are real; wedding is Sep 26, 2026)
- "Get measured for tux and send numbers" — everyone, due Aug 1, requires_confirmation true ("Confirm you sent your measurements").
- "Try on tux at pickup and flag fit issues" — everyone, due Sep 23, requires_confirmation true.
- "Buy a case of Coors Light for Samantha and put it on ice" — assign one groomsman, due Sep 25, priority high, requires_confirmation true ("Confirm the case is bought and on ice, cold and in a cooler").
- "Run the cigar bar: buy cigars, cutters, lighters, ashtrays" — assign one groomsman, due Sep 12, requires_confirmation true. Description note: confirm the venue allows cigars and open flame before buying.
- "Confirm venue allows cigars and open flame" — same groomsman as cigar bar, due Sep 5.
- "Day-of emergency kit (safety pins, stain wipes, Advil, chargers)" — assign one groomsman, due Sep 24.

Leave the app easy for me to add more, these are just the starters so it isn't empty on day one.

---

## 12. Implementation roadmap

Build in phases. Each phase should be demoable before moving on. Don't jump ahead.

**Phase 0 — Setup.** Pick the stack, scaffold the repo, wire the database, commit a working "hello world" that deploys. Write the README with your stack choice and the accounts/env vars needed.

**Phase 1 — Auth and data.** Magic-link login, the data model from section 6, and a seed script that loads section 11. I can log in as admin, a test groomsman can log in.

**Phase 2 — Groomsman experience.** My Tasks list, task detail, status changes, notes, and confirmations. Everything writes to task_updates.

**Phase 3 — Admin experience.** Dashboard grouped by person with the status rollup, the activity feed, and the task editor + people management.

**Phase 4 — Calendar.** Add-to-Calendar .ics on every task, verified in Google, Apple, and Outlook.

**Phase 5 — Reminders.** The scheduled job, email + SMS sends on the section 7 schedule, with logging and no double-sends. Test by setting a due date a day or two out and watching it fire.

**Phase 6 — Polish and launch.** Mobile pass, empty states, error states, deploy to production, load real phone numbers, send myself and one groomsman a real invite, then invite the rest.

---

## 13. How to build this in Claude Code

Step by step, assuming you've never pointed Claude Code at a project like this.

**1. Install and set up.** Install Claude Code (`npm install -g @anthropic-ai/claude-code`), then create an empty folder for the project and open a terminal in it.

**2. Drop this spec in.** Copy this file into that folder as `SPEC.md`. That way Claude Code can read it directly.

**3. Start Claude Code.** Run `claude` in the folder.

**4. Opening prompt.** Paste something like:

> Read SPEC.md. It's the full requirements for a small groomsmen task-tracking app. Before writing code, tell me the stack you recommend and why (it must meet the required capabilities in section 9), and give me the list of third-party accounts and env vars I'll need to create. Then wait for my go-ahead. After I approve, build Phase 0 from the roadmap and stop so I can verify before we continue.

**5. Provision accounts.** When it hands you the account list (database, email, SMS, host), go create those, and paste the keys into the `.env` file it set up. Never paste secrets into the chat, put them in `.env`.

**6. Build phase by phase.** After each phase, tell it what you tested and either "looks good, do Phase N+1" or what's broken. A good per-phase prompt:

> Phase 1 works, I logged in as admin and as a test groomsman. Build Phase 2 now. Keep it to the scope in SPEC.md sections 4.1 through 4.3, don't add extra features.

**7. Keep it from over-building.** If it starts adding things section 8 rules out, point it back: "Section 8 says no file uploads in v1, drop that." The spec is your leash.

**8. Test the reminders honestly.** Reminders are the one thing you can't eyeball. Ask it to create a task due tomorrow, then run the scheduler manually (ask it how), and confirm you actually get the email and text.

**9. Deploy and invite.** Have it deploy to the host from Phase 6, load the real phone numbers, then send yourself an invite first. Once your own login and one groomsman's login work end to end, invite the other five.

**10. Handoff.** Ask it to write a short "how to run and maintain this" section in the README: how to add a task, add a person, and where reminders are configured. That's your manual after the wedding when you've forgotten how any of it works.

---

## 14. Definition of done

- I can log in, add a groomsman, create a task, assign it, and set a due date.
- A groomsman can log in by email link, see their tasks, mark one done, and confirm a confirmation-required one.
- The Coors Light task cannot be confirmed without an explicit confirm, and I see the timestamp.
- Add-to-Calendar works on Google, Apple, and Outlook.
- A task due in two days triggers an email and a text.
- My dashboard shows, at a glance, who has done what and what's overdue.

If those six are true, ship it and send the invites.
