import { toZonedTime } from "date-fns-tz";
import { requireSession } from "@/lib/auth/session";
import { getLocalDateString, getCycleInfo, TIMEZONE } from "@/lib/cycle";
import { findDailyCheckin, getMainFrictionOptions } from "@/lib/notion/daily";
import { findReadingSessions } from "@/lib/notion/reading";
import { findActivitiesByDate } from "@/lib/notion/activities";
import TodayClient from "@/components/TodayClient";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  await requireSession();

  const today = getLocalDateString();
  const cycle = getCycleInfo(today);

  const [daily, reading, activities, frictionOptions] = await Promise.all([
    findDailyCheckin(today).catch(() => null),
    findReadingSessions(today).catch(() => []),
    findActivitiesByDate(today).catch(() => []),
    getMainFrictionOptions().catch(() => []),
  ]);

  const zoned = toZonedTime(new Date(), TIMEZONE);
  const isWorkday = zoned.getDay() >= 1 && zoned.getDay() <= 5;

  const activitiesSimple = activities.map((a) => ({
    id: a.id,
    activityType: a.activityType,
    minutes: a.minutes,
  }));

  return (
    <TodayClient
      data={{
        date: today,
        cycle,
        daily,
        reading,
        activities: activitiesSimple,
        frictionOptions,
        isWorkday,
      }}
    />
  );
}
