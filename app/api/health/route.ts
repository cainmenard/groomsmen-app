import { NextResponse } from "next/server";

// Lightweight liveness check. Does not touch the database so it stays green
// even before DATABASE_URL is provisioned. Phase 1 adds a deeper DB check.
export function GET() {
  return NextResponse.json({
    status: "ok",
    app: "Groomsmen HQ",
    phase: 0,
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    time: new Date().toISOString(),
  });
}
