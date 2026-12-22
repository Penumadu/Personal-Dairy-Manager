import type { Item, ItemMetadata, ItemType } from '@/types';

interface D1ApiQueryResult<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta?: Record<string, unknown>;
}

interface D1ApiEnvelope<T = Record<string, unknown>> {
  success: boolean;
  errors?: Array<{ code: number; message: string }>;
  result?: D1ApiQueryResult<T>[];
}

export interface ItemRow {
  id: string;
  user_id: string;
  type: ItemType;
  title: string;
  content: string;
  tags: string;
  favorite: number;
  archived: number;
  created_at: string;
  updated_at: string;
  reminder_date: string | null;
  reminder_sent: number;
  reminder_phone: string | null;
  reminder_email: string | null;
  metadata: string | null;
}

function getD1Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

  if (!accountId || !databaseId || !apiToken) {
    const missing = [
      !accountId && 'CLOUDFLARE_ACCOUNT_ID',
      !databaseId && 'CLOUDFLARE_D1_DATABASE_ID',
      !apiToken && 'CLOUDFLARE_API_TOKEN',
    ].filter(Boolean);
    throw new Error(
      `Cloudflare D1 is not configured. Missing environment variable(s): ${missing.join(', ')}`
    );
  }

  return { accountId, databaseId, apiToken };
}

export async function queryD1<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const { accountId, databaseId, apiToken } = getD1Config();

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql, params }),
      cache: 'no-store',
    }
  );

  const data = (await res.json().catch(() => null)) as D1ApiEnvelope<T> | null;

  if (!res.ok || !data?.success) {
    const errMsg =
      data?.errors?.map((e) => e.message).join('; ') ||
      `Cloudflare D1 request failed with status ${res.status}`;
    throw new Error(errMsg);
  }

  return data.result?.[0]?.results ?? [];
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function rowToItem(row: ItemRow): Item {
  const item: Item = {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    content: row.content,
    tags: safeParseJson<string[]>(row.tags, []),
    favorite: Boolean(row.favorite),
    archived: Boolean(row.archived),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    reminderSent: Boolean(row.reminder_sent),
  };

  if (row.reminder_date) item.reminderDate = row.reminder_date;
  if (row.reminder_phone) item.reminderPhone = row.reminder_phone;
  if (row.reminder_email) item.reminderEmail = row.reminder_email;

  const metadata = safeParseJson<ItemMetadata | undefined>(row.metadata, undefined);
  if (metadata && Object.keys(metadata).length > 0) {
    item.metadata = metadata;
  }

  return item;
}
