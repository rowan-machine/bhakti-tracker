import "server-only";
import { getNotionClient } from "./client";
import { CycleInfo } from "../cycle";
import { buildAppKeyFilter, getTitlePropertyName, getAppKeyPropertyName } from "./props";

export function cycleAppKey(cycleNumber: number): string {
  return `bhakti-cycle|${cycleNumber}`;
}

export async function findOrCreateCycle(cycleInfo: CycleInfo): Promise<string> {
  const db = process.env.NOTION_DB_CYCLE_REVIEWS;
  if (!db) throw new Error("NOTION_DB_CYCLE_REVIEWS is not configured");

  const notion = getNotionClient();
  const appKey = cycleAppKey(cycleInfo.cycleNumber);
  const titleProp = await getTitlePropertyName(db);
  const appKeyProp = await getAppKeyPropertyName(db);

  const filters = await buildAppKeyFilter(db, appKey);
  const existing = await notion.dataSources.query({
    data_source_id: db,
    filter: filters.length > 1 ? { or: filters } : filters[0],
  });

  if (existing.results.length > 0) {
    return existing.results[0].id;
  }

  const props: Record<string, unknown> = {
    [titleProp]: { title: [{ text: { content: appKey } }] },
    "Start Date": {
      date: { start: cycleInfo.localDate },
    },
  };
  if (appKeyProp && appKeyProp !== titleProp) {
    props[appKeyProp] = { rich_text: [{ text: { content: appKey } }] };
  }

  const page = await notion.pages.create({
    parent: { type: "data_source_id", data_source_id: db },
    properties: props as any,
  });

  return page.id;
}
