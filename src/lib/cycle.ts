import { differenceInDays } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

export const TIMEZONE = "America/Chicago";
export const ANCHOR_DATE = "2026-08-24";
export const CYCLE_LENGTH = 24;
export const ON_DAYS = 17;

function startOfDayInChicago(isoDate: string): Date {
  return fromZonedTime(`${isoDate}T00:00:00`, TIMEZONE);
}

export function getLocalDateString(d = new Date()): string {
  const zoned = toZonedTime(d, TIMEZONE);
  const year = zoned.getFullYear();
  const month = String(zoned.getMonth() + 1).padStart(2, "0");
  const day = String(zoned.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface CycleInfo {
  localDate: string;
  cycleNumber: number;
  cycleDay: number;
  phase: "ON" | "REST";
}

export function getCycleInfo(localDate: string): CycleInfo {
  const anchor = startOfDayInChicago(ANCHOR_DATE);
  const target = startOfDayInChicago(localDate);
  const dayOffset = differenceInDays(target, anchor);

  const cycleIndex = Math.floor(dayOffset / CYCLE_LENGTH);
  const cycleDay = dayOffset - cycleIndex * CYCLE_LENGTH + 1;

  return {
    localDate,
    cycleNumber: cycleIndex + 1,
    cycleDay,
    phase: cycleDay <= ON_DAYS ? "ON" : "REST",
  };
}

export function getCycleRange(localDate: string): { start: string; end: string } {
  const info = getCycleInfo(localDate);
  const anchor = startOfDayInChicago(ANCHOR_DATE);
  const cycleStart = new Date(anchor);
  cycleStart.setDate(anchor.getDate() + (info.cycleNumber - 1) * CYCLE_LENGTH);
  const cycleEnd = new Date(cycleStart);
  cycleEnd.setDate(cycleStart.getDate() + CYCLE_LENGTH - 1);

  const startStr = toZonedTime(cycleStart, TIMEZONE).toISOString().slice(0, 10);
  const endStr = toZonedTime(cycleEnd, TIMEZONE).toISOString().slice(0, 10);
  return { start: startStr, end: endStr };
}
