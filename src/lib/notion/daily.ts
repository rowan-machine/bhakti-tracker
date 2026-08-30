import "server-only";
import type { PageObjectResponse, PartialPageObjectResponse } from "@notionhq/client/build/src/api-endpoints";
import { getNotionClient } from "./client";
import { mapDailyCheckin } from "./mappers";
import { DailyCheckin, DailyCheckinInput, Moment } from "./types";
import { findOrCreateCycle } from "./cycles";
import { getCycleInfo } from "../cycle";
import { buildAppKeyFilter, getTitlePropertyName, getAppKeyPropertyName } from "./props";

const db = () => {
  const id = process.env.NOTION_DB_DAILY_CHECKINS;
  if (!id) throw new Error("NOTION_DB_DAILY_CHECKINS is not configured");
  return id;
};

const SELECT_FIELDS = new Set([
  "Japa Attention",
  "Morning Program",
  "Work Context",
  "Śāstra Quality",
  "Śāstra Load",
]);

const MULTI_SELECT_FIELDS = new Set(["Main Friction"]);

const NUMBER_FIELDS = new Set([
  "Japa Rounds",
  "Sleep Hours",
  "Japa Attention",
  "Duty Stewardship",
  "Offering & Remembrance",
  "Equanimity",
  "Śāstra Quality",
  "Energy",
  "Overwhelm",
  "Recovery",
]);

function appKey(localDate: string): string {
  return `bhakti-day|${localDate}`;
}

export async function getMainFrictionOptions(): Promise<string[]> {
  const notion = getNotionClient();
  const dsId = db();
  try {
    const ds = await notion.dataSources.retrieve({ data_source_id: dsId });
    const prop = ds.properties?.["Main Friction"];
    if (prop?.type === "multi_select") {
      return prop.multi_select.options.map((o: { name: string }) => o.name);
    }
  } catch {
    // fall through to defaults
  }
  return ["Japa rushed", "Poor sleep", "Work pressure", "Heavy reading", "Social strain", "Low energy", "Overcommitment"];
}

export async function findDailyCheckin(localDate: string): Promise<DailyCheckin | null> {
  const notion = getNotionClient();
  const key = appKey(localDate);
  const filters = await buildAppKeyFilter(db(), key);
  const result = await notion.dataSources.query({
    data_source_id: db(),
    filter: filters.length > 1 ? { or: filters } : filters[0],
  });

  if (result.results.length === 0) return null;
  const first = result.results[0] as PageObjectResponse | PartialPageObjectResponse;
  return mapDailyCheckin(first);
}

export async function upsertDailyCheckin(input: DailyCheckinInput): Promise<DailyCheckin> {
  const notion = getNotionClient();
  const key = appKey(input.date);
  const cycleInfo = getCycleInfo(input.date);
  const cycleId = await findOrCreateCycle(cycleInfo);
  const titleProp = await getTitlePropertyName(db());
  const appKeyProp = await getAppKeyPropertyName(db());

  const existing = await findDailyCheckin(input.date);

  const completed = new Set(existing ? existing.completedMoments : []);
  completed.add(input.moment);

  const completedMulti = Array.from(completed).map((m) => ({ name: m }));

  const notionProps: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input.values)) {
    if (v === null || v === undefined) continue;

    if (NUMBER_FIELDS.has(k) && typeof v === "number" && !Number.isNaN(v)) {
      notionProps[k] = { number: v };
    } else if (SELECT_FIELDS.has(k) && typeof v === "string" && v.length > 0) {
      notionProps[k] = { select: { name: v } };
    } else if (MULTI_SELECT_FIELDS.has(k) && Array.isArray(v)) {
      notionProps[k] = { multi_select: v.filter((x): x is string => typeof x === "string").map((name) => ({ name })) };
    } else if (typeof v === "boolean") {
      notionProps[k] = { checkbox: v };
    } else if (typeof v === "string" && v.length > 0) {
      notionProps[k] = { rich_text: [{ text: { content: v } }] };
    } else if (typeof v === "number" && !Number.isNaN(v)) {
      notionProps[k] = { number: v };
    }
  }

  const baseProps: Record<string, unknown> = {
    [titleProp]: { title: [{ text: { content: key } }] },
    Date: { date: { start: input.date } },
    "Completed Moments": { multi_select: completedMulti },
    Cycle: { relation: [{ id: cycleId }] },
  };
  if (appKeyProp && appKeyProp !== titleProp) {
    baseProps[appKeyProp] = { rich_text: [{ text: { content: key } }] };
  }

  const properties: Record<string, unknown> = { ...baseProps, ...notionProps };

  if (existing) {
    await notion.pages.update({
      page_id: existing.id,
      properties: properties as any,
    });
  } else {
    await notion.pages.create({
      parent: { type: "data_source_id", data_source_id: db() },
      properties: properties as any,
    });
  }

  const after = await findDailyCheckin(input.date);
  if (!after) throw new Error("Failed to persist daily check-in");
  return after;
}
