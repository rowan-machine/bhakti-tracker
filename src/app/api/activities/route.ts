import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { createOrUpdateActivity } from "@/lib/notion/activities";

const bodySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  clientSaveToken: z.string().uuid(),
  domain: z.string().min(1),
  activityType: z.string().min(1),
  minutes: z.number().int().min(0),
  location: z.string().min(1),
  planned: z.boolean(),
  presence: z.number().int().min(1).max(5).optional(),
  energyEffect: z.number().int().min(1).max(5).optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
  }

  try {
    const activity = await createOrUpdateActivity(parsed.data);
    return NextResponse.json({ ok: true, activity });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
