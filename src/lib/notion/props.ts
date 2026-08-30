import "server-only";
import { getNotionClient } from "./client";

const cache = new Map<string, Record<string, { type: string }>>();

export async function getDataSourceProperties(
  dataSourceId: string
): Promise<Record<string, { type: string }>> {
  if (cache.has(dataSourceId)) return cache.get(dataSourceId)!;
  const notion = getNotionClient();
  const ds = (await notion.dataSources.retrieve({
    data_source_id: dataSourceId,
  })) as { properties?: Record<string, { type: string }> };
  const props = ds.properties ?? {};
  cache.set(dataSourceId, props);
  return props;
}

export async function getTitlePropertyName(dataSourceId: string): Promise<string> {
  const props = await getDataSourceProperties(dataSourceId);
  for (const [name, config] of Object.entries(props)) {
    if (config.type === "title") return name;
  }
  // Fallback to a conventional title property
  return "Name";
}

export async function getAppKeyPropertyName(dataSourceId: string): Promise<string | null> {
  const props = await getDataSourceProperties(dataSourceId);
  if ("App Key" in props) return "App Key";
  // If no explicit App Key, use the title property
  for (const [name, config] of Object.entries(props)) {
    if (config.type === "title") return name;
  }
  return null;
}

export async function buildAppKeyFilter(
  dataSourceId: string,
  key: string
): Promise<any[]> {
  const props = await getDataSourceProperties(dataSourceId);
  const filters: Record<string, unknown>[] = [];
  for (const [name, config] of Object.entries(props)) {
    if (config.type === "title") {
      filters.push({ property: name, title: { equals: key } });
    }
    if (config.type === "rich_text" && (name === "App Key" || filters.length === 0)) {
      filters.push({ property: name, rich_text: { equals: key } });
    }
  }
  return filters;
}
