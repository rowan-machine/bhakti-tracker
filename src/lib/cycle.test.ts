import { describe, expect, it } from "vitest";
import { getCycleInfo, getLocalDateString } from "./cycle";

describe("cycle engine", () => {
  it("anchor is cycle 1 day 1 ON", () => {
    const info = getCycleInfo("2026-08-24");
    expect(info).toEqual({
      localDate: "2026-08-24",
      cycleNumber: 1,
      cycleDay: 1,
      phase: "ON",
    });
  });

  it("cycle 1 day 17 ON to day 18 REST", () => {
    expect(getCycleInfo("2026-09-09")).toMatchObject({
      cycleNumber: 1,
      cycleDay: 17,
      phase: "ON",
    });
    expect(getCycleInfo("2026-09-10")).toMatchObject({
      cycleNumber: 1,
      cycleDay: 18,
      phase: "REST",
    });
  });

  it("cycle 1 REST day 7 to cycle 2 ON day 1", () => {
    expect(getCycleInfo("2026-09-16")).toMatchObject({
      cycleNumber: 1,
      cycleDay: 24,
      phase: "REST",
    });
    expect(getCycleInfo("2026-09-17")).toMatchObject({
      cycleNumber: 2,
      cycleDay: 1,
      phase: "ON",
    });
  });

  it("handles dates before the anchor", () => {
    expect(getCycleInfo("2026-08-23")).toMatchObject({
      cycleNumber: 0,
      cycleDay: 24,
      phase: "REST",
    });
  });

  it("handles DST boundaries without shifting the cycle", () => {
    // DST starts 2026-03-08, ends 2026-11-01 in America/Chicago
    // These days should still be exactly one calendar day apart.
    const beforeDst = getCycleInfo("2026-11-01");
    const afterDst = getCycleInfo("2026-11-02");
    expect(afterDst.cycleDay).toBe(beforeDst.cycleDay + 1);
  });
});
