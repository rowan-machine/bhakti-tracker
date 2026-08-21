import {
  PageObjectResponse,
  PartialPageObjectResponse,
  PropertyItemObjectResponse,
} from "@notionhq/client/build/src/api-endpoints";
import { Moment, DailyCheckin, Activity } from "./types";

function isFullPage(
  page: PageObjectResponse | PartialPageObjectResponse
): page is PageObjectResponse {
  return "properties" in page;
}

function getTitle(page: PageObjectResponse): string {
  for (const [key, prop] of Object.entries(page.properties)) {
    if (prop.type === "title" && prop.title.length > 0) {
      return prop.title.map((t) => t.plain_text).join("");
    }
  }
  return "";
}

function getRichText(page: PageObjectResponse, name: string): string {
  const prop = page.properties[name];
  if (prop?.type === "rich_text") {
    return prop.rich_text.map((t) => t.plain_text).join("");
  }
  return "";
}

function getSelect(page: PageObjectResponse, name: string): string | null {
  const prop = page.properties[name];
  if (prop?.type === "select" && prop.select) {
    return prop.select.name;
  }
  return null;
}

function getMultiSelect(page: PageObjectResponse, name: string): string[] {
  const prop = page.properties[name];
  if (prop?.type === "multi_select") {
    return prop.multi_select.map((s) => s.name);
  }
  return [];
}

function getNumber(page: PageObjectResponse, name: string): number | null {
  const prop = page.properties[name];
  if (prop?.type === "number") {
    return prop.number;
  }
  return null;
}

function getCheckbox(page: PageObjectResponse, name: string): boolean {
  const prop = page.properties[name];
  if (prop?.type === "checkbox") {
    return prop.checkbox;
  }
  return false;
}

function getRelationFirst(page: PageObjectResponse, name: string): string | undefined {
  const prop = page.properties[name];
  if (prop?.type === "relation" && prop.relation.length > 0) {
    return prop.relation[0].id;
  }
  return undefined;
}

export function mapDailyCheckin(
  page: PageObjectResponse | PartialPageObjectResponse
): DailyCheckin {
  if (!isFullPage(page)) {
    throw new Error("Notion page missing properties");
  }

  const appKey = getTitle(page) || getRichText(page, "App Key");
  const completedMoments = getMultiSelect(page, "Completed Moments").filter(
    (m): m is Moment =>
      m === "Morning" || m === "Work" || m === "Reading" || m === "Evening"
  );

  const values: Record<string, unknown> = {};
  for (const [name, prop] of Object.entries(page.properties)) {
    if (prop.type === "number") values[name] = prop.number;
    else if (prop.type === "select" && prop.select) values[name] = prop.select.name;
    else if (prop.type === "multi_select") values[name] = prop.multi_select.map((s) => s.name);
    else if (prop.type === "rich_text") values[name] = prop.rich_text.map((t) => t.plain_text).join("");
    else if (prop.type === "checkbox") values[name] = prop.checkbox;
    else if (prop.type === "title") values[name] = prop.title.map((t) => t.plain_text).join("");
    else if (prop.type === "date" && prop.date) values[name] = prop.date.start;
  }

  return {
    id: page.id,
    appKey,
    completedMoments,
    cycleId: getRelationFirst(page, "Cycle"),
    date: getDate(page, "Date") ?? "",
    values,
  };
}

export function mapActivity(
  page: PageObjectResponse | PartialPageObjectResponse
): Activity {
  if (!isFullPage(page)) {
    throw new Error("Notion page missing properties");
  }

  return {
    id: page.id,
    appKey: getTitle(page) || getRichText(page, "App Key"),
    date: getDate(page, "Date") ?? "",
    domain: getSelect(page, "Domain") ?? getRichText(page, "Domain"),
    activityType: getSelect(page, "Activity Type") ?? getRichText(page, "Activity Type"),
    minutes: getNumber(page, "Minutes") ?? 0,
    location: getSelect(page, "Location") ?? getRichText(page, "Location"),
    planned: getCheckbox(page, "Planned"),
    presence: getNumber(page, "Presence") ?? undefined,
    energyEffect: getNumber(page, "Energy Effect") ?? undefined,
    notes: getRichText(page, "Notes"),
  };
}

function getDate(page: PageObjectResponse, name: string): string | null {
  const prop = page.properties[name];
  if (prop?.type === "date" && prop.date) {
    return prop.date.start;
  }
  return null;
}

export function toNotionProperties(values: Record<string, unknown>): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === "number" && !Number.isNaN(value)) {
      props[key] = { number: value };
    } else if (typeof value === "boolean") {
      props[key] = { checkbox: value };
    } else if (typeof value === "string") {
      if (value.length <= 0) continue;
      props[key] = { rich_text: [{ text: { content: value } }] };
    } else if (value === null || value === undefined) {
      continue;
    }
  }
  return props;
}
