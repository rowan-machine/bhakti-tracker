import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { upsertDailyCheckin } from "@/lib/notion/daily";
import { Moment } from "@/lib/notion/types";

const bodySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  moment: z.enum(["Morning", "Work", "Reading", "Evening"] as const),
  values: z.record(z.string(), z.unknown()),
});

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  try {
    const checkin = await upsertDailyCheckin({
      date: parsed.data.date,
      moment: parsed.data.moment as Moment,
      values: parsed.data.values,
    });
    return NextResponse.json({ ok: true, checkin });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
