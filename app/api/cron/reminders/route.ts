import { NextResponse } from "next/server";

// Reminder scheduler endpoint. Vercel Cron hits this once each morning (see
// vercel.json). It is protected by CRON_SECRET so only the scheduler can
// trigger sends. The actual send/idempotency logic lands in Phase 5; for now
// this proves the wiring and the auth guard.
export function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  // Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`.
  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    status: "ok",
    ran: "reminders",
    phase: 0,
    note: "No sends yet — reminder logic is implemented in Phase 5.",
    time: new Date().toISOString(),
  });
}
