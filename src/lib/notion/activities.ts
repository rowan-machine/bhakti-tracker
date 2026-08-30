import "server-only";
import type { PageObjectResponse, PartialPageObjectResponse } from "@notionhq/client/build/src/api-endpoints";
import { getNotionClient } from "./client";
import { mapActivity } from "./mappers";
import { Activity, ActivityInput } from "./types";
import { buildAppKeyFilter, getTitlePropertyName, getAppKeyPropertyName } from "./props";
import { findDailyCheckin } from "./daily";
import { findOrCreateCycle } from "./cycles";
import { getCycleInfo } from "../cycle";

const db = () => {
  const id = process.env.NOTION_DB_ACTIVITIES;
  if (!id) throw new Error("NOTION_DB_ACTIVITIES is not configured");
  return id;
};

function appKey(input: ActivityInput): string {
  return `bhakti-activity|${input.date}|${input.clientSaveToken}`;
}

export async function findActivityByAppKey(
  date: string,
  clientSaveToken: string
): Promise<Activity | null> {
  const notion = getNotionClient();
  const key = `bhakti-activity|${date}|${clientSaveToken}`;
  const filters = await buildAppKeyFilter(db(), key);
  const result = await notion.dataSources.query({
    data_source_id: db(),
    filter: filters.length > 1 ? { or: filters } : filters[0],
  });

  if (result.results.length === 0) return null;
  const first = result.results[0] as PageObjectResponse | PartialPageObjectResponse;
  return mapActivity(first);
}

export async function createOrUpdateActivity(input: ActivityInput): Promise<Activity> {
  const notion = getNotionClient();
  const key = appKey(input);
  const cycleInfo = getCycleInfo(input.date);
  const cycleId = await findOrCreateCycle(cycleInfo);
  const titleProp = await getTitlePropertyName(db());
  const appKeyProp = await getAppKeyPropertyName(db());

  const existing = await findActivityByAppKey(input.date, input.clientSaveToken);
  if (existing) return existing;

  const daily = await findDailyCheckin(input.date);

  const properties: Record<string, unknown> = {
    [titleProp]: { title: [{ text: { content: key } }] },
    Date: { date: { start: input.date } },
    Domain: { select: { name: input.domain } },
    "Activity Type": { select: { name: input.activityType } },
    Minutes: { number: input.minutes },
    Location: { select: { name: input.location } },
    Planned: { checkbox: input.planned },
    Cycle: { relation: [{ id: cycleId }] },
  };
  if (appKeyProp && appKeyProp !== titleProp) {
    properties[appKeyProp] = { rich_text: [{ text: { content: key } }] };
  }

  if (input.presence !== undefined) {
    properties["Presence"] = { number: input.presence };
  }
  if (input.energyEffect !== undefined) {
    properties["Energy Effect"] = { number: input.energyEffect };
  }
  if (input.notes && input.notes.length > 0) {
    properties["Notes"] = { rich_text: [{ text: { content: input.notes } }] };
  }
  if (daily) {
    properties["Daily Check-in"] = { relation: [{ id: daily.id }] };
  }

  const page = await notion.pages.create({
    parent: { type: "data_source_id", data_source_id: db() },
    properties: properties as any,
  });

  return mapActivity(page);
}

export async function findActivitiesByDate(date: string): Promise<Activity[]> {
  const notion = getNotionClient();
  const result = await notion.dataSources.query({
    data_source_id: db(),
    filter: {
      property: "Date",
      date: { equals: date },
    },
  });
  return result.results.map((page) => mapActivity(page as PageObjectResponse | PartialPageObjectResponse));
}

export async function archiveActivity(id: string): Promise<void> {
  const notion = getNotionClient();
  await notion.pages.update({
    page_id: id,
    archived: true,
  });
}

export async function updateActivity(
  id: string,
  patch: Partial<ActivityInput>
): Promise<Activity> {
  const notion = getNotionClient();
  const props: Record<string, unknown> = {};

  if (patch.minutes !== undefined) props["Minutes"] = { number: patch.minutes };
  if (patch.presence !== undefined) props["Presence"] = { number: patch.presence };
  if (patch.energyEffect !== undefined) props["Energy Effect"] = { number: patch.energyEffect };
  if (patch.notes !== undefined) {
    props["Notes"] =
      patch.notes.length > 0
        ? { rich_text: [{ text: { content: patch.notes } }] }
        : { rich_text: [] };
  }

  const page = await notion.pages.update({
    page_id: id,
    properties: props as any,
  });

  return mapActivity(page);
}
