import { isToday, isPast, startOfDay, format } from 'date-fns';
import type { Item, ItemType } from '@/types';

/** Safely convert a Firestore Timestamp, JS Date, or serializable value to a JS Date */
export function toDate(value: unknown): Date {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

/** Extract a YouTube video ID from common watch/short/embed URLs or raw 11-char IDs */
export function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([^&\s?/]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function getYouTubeWatchUrl(content: string): string | null {
  const videoId = extractYouTubeId(content.trim());
  return videoId ? `https://www.youtube.com/watch?v=${videoId}` : getSafeHttpUrl(content);
}

export function getYouTubeThumbnailUrl(content: string): string | null {
  const videoId = extractYouTubeId(content.trim());
  return videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : null;
}

/** Ensure user-provided URLs only use http: or https: protocols */
export function getSafeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getDomainFromUrl(rawUrl: string): string | null {
  const safe = getSafeHttpUrl(rawUrl);
  if (!safe) return null;
  try {
    return new URL(safe).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export type ReminderStatus = 'sent' | 'today' | 'overdue' | 'upcoming';

export function getReminderStatus(item: Item): ReminderStatus | null {
  if (item.type !== 'reminder') return null;
  if (item.reminderSent) return 'sent';
  if (!item.reminderDate) return 'upcoming';
  const date = toDate(item.reminderDate);
  if (isToday(date)) return 'today';
  if (isPast(startOfDay(date))) return 'overdue';
  return 'upcoming';
}

export function formatDayKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export const ITEM_TYPE_META: Record<
  ItemType,
  {
    label: string;
    pluralLabel: string;
    pillClass: string;
    dotClass: string;
    accentBorderClass: string;
  }
> = {
  note: {
    label: 'Note',
    pluralLabel: 'Notes',
    pillClass: 'type-pill-note',
    dotClass: 'bg-emerald-500',
    accentBorderClass: 'border-l-emerald-500/70',
  },
  url: {
    label: 'Link',
    pluralLabel: 'Links',
    pillClass: 'type-pill-url',
    dotClass: 'bg-sky-500',
    accentBorderClass: 'border-l-sky-500/70',
  },
  youtube: {
    label: 'YouTube',
    pluralLabel: 'YouTube',
    pillClass: 'type-pill-youtube',
    dotClass: 'bg-rose-500',
    accentBorderClass: 'border-l-rose-500/70',
  },
  reminder: {
    label: 'Reminder',
    pluralLabel: 'Reminders',
    pillClass: 'type-pill-reminder',
    dotClass: 'bg-amber-500',
    accentBorderClass: 'border-l-amber-500/70',
  },
};
