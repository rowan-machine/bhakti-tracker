import "server-only";
import { getNotionClient } from "./client";

export interface ReadingSession {
  id: string;
  book: string;
  minutes: number;
  pages?: number;
}

const db = () => {
  const id = process.env.NOTION_DB_READING_SESSIONS;
  if (!id) throw new Error("NOTION_DB_READING_SESSIONS is not configured");
  return id;
};

function getNumber(props: Record<string, unknown>, name: string): number | undefined {
  const p = props[name] as { number?: number } | undefined;
  return p?.number;
}

function getText(page: { properties: Record<string, unknown> }, name: string): string {
  const p = page.properties[name] as
    | { rich_text?: { plain_text: string }[]; title?: { plain_text: string }[] }
    | undefined;
  const arr = p?.title || p?.rich_text;
  if (!arr) return "";
  return arr.map((t) => t.plain_text).join("");
}

export async function findReadingSessions(date: string): Promise<ReadingSession[]> {
  const notion = getNotionClient();
  const result = await notion.dataSources.query({
    data_source_id: db(),
    filter: {
      property: "Date",
      date: { equals: date },
    },
  });

  return result.results.map((page) => {
    const props = (page as { properties: Record<string, unknown> }).properties;
    const actualMinutes = getNumber(props, "Actual New Reading Minutes");
    const fallbackMinutes = getNumber(props, "Duration in Minutes");
    const pages = getNumber(props, "Pages");

    return {
      id: page.id,
      book: getText({ properties: props }, "Book"),
      minutes: actualMinutes ?? fallbackMinutes ?? 0,
      pages,
    };
  });
}
