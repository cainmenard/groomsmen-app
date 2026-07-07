export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6 py-16">
      <div className="flex flex-col gap-3">
        <span className="text-sm font-medium uppercase tracking-widest text-amber-400">
          Groomsmen HQ
        </span>
        <h1 className="text-4xl font-semibold sm:text-5xl">
          What you&rsquo;re on the hook for, and by when.
        </h1>
        <p className="text-lg text-stone-400">
          Cain &amp; Samantha &mdash; September 26, 2026. Invite-only. Six
          groomsmen plus one very organized groom.
        </p>
      </div>

      <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-5">
        <p className="text-sm text-stone-400">
          <span className="font-semibold text-stone-200">Phase 0 &mdash; Setup.</span>{" "}
          Scaffold is live and deployable. Magic-link login, tasks, calendar,
          and reminders arrive in the phases ahead.
        </p>
      </div>

      <p className="text-sm text-stone-500">
        Health check:{" "}
        <a className="text-amber-400 underline" href="/api/health">
          /api/health
        </a>
      </p>
    </main>
  );
}
