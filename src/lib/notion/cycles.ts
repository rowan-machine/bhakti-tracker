import "server-only";
import { getNotionClient } from "./client";
import { CycleInfo } from "../cycle";

export function cycleAppKey(cycleNumber: number): string {
  return `bhakti-cycle|${cycleNumber}`;
}

export async function findOrCreateCycle(cycleInfo: CycleInfo): Promise<string> {
  const db = process.env.NOTION_DB_CYCLE_REVIEWS;
  if (!db) throw new Error("NOTION_DB_CYCLE_REVIEWS is not configured");

  const notion = getNotionClient();
  const appKey = cycleAppKey(cycleInfo.cycleNumber);

  const existing = await notion.dataSources.query({
    data_source_id: db,
    filter: {
      or: [
        { property: "Name", title: { equals: appKey } },
        { property: "App Key", rich_text: { equals: appKey } },
      ],
    },
  });

  if (existing.results.length > 0) {
    return existing.results[0].id;
  }

  const page = await notion.pages.create({
    parent: { type: "data_source_id", data_source_id: db },
    properties: {
      Name: {
        title: [{ text: { content: appKey } }],
      },
      "App Key": {
        rich_text: [{ text: { content: appKey } }],
      },
      "Start Date": {
        date: { start: cycleInfo.localDate },
      },
    } as any,
  });

  return page.id;
}
