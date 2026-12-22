import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { queryD1, rowToItem, type ItemRow } from '@/lib/d1';
import { verifyFirebaseRequest } from '@/lib/server-auth';
import type { ItemType } from '@/types';

const VALID_TYPES = new Set<ItemType>(['url', 'note', 'youtube', 'reminder']);

export async function GET(request: NextRequest) {
  try {
    const user = await verifyFirebaseRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await queryD1<ItemRow>(
      `SELECT * FROM items WHERE user_id = ? ORDER BY created_at DESC`,
      [user.uid]
    );

    return NextResponse.json({ items: rows.map(rowToItem) });
  } catch (error) {
    console.error('GET /api/items error:', error);
    const message = error instanceof Error ? error.message : 'Failed to load items';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await verifyFirebaseRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const type = body?.type as ItemType;
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const content = typeof body?.content === 'string' ? body.content.trim() : '';

    if (!VALID_TYPES.has(type)) {
      return NextResponse.json({ error: 'Invalid item type' }, { status: 400 });
    }
    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    const tags = Array.isArray(body?.tags)
      ? body.tags.filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0)
      : [];

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const reminderDate =
      typeof body?.reminderDate === 'string' && body.reminderDate.trim()
        ? body.reminderDate.trim()
        : null;
    const reminderPhone =
      typeof body?.reminderPhone === 'string' && body.reminderPhone.trim()
        ? body.reminderPhone.trim()
        : null;
    const reminderEmail =
      typeof body?.reminderEmail === 'string' && body.reminderEmail.trim()
        ? body.reminderEmail.trim()
        : null;
    const metadata =
      body?.metadata && typeof body.metadata === 'object' && Object.keys(body.metadata).length > 0
        ? JSON.stringify(body.metadata)
        : null;

    await queryD1(
      `INSERT INTO items (
        id, user_id, type, title, content, tags,
        favorite, archived, created_at, updated_at,
        reminder_date, reminder_sent, reminder_phone, reminder_email, metadata
      ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, 0, ?, ?, ?)`,
      [
        id,
        user.uid,
        type,
        title,
        content,
        JSON.stringify(tags),
        now,
        now,
        reminderDate,
        reminderPhone,
        reminderEmail,
        metadata,
      ]
    );

    const rows = await queryD1<ItemRow>(
      `SELECT * FROM items WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, user.uid]
    );

    return NextResponse.json({ item: rows[0] ? rowToItem(rows[0]) : null }, { status: 201 });
  } catch (error) {
    console.error('POST /api/items error:', error);
    const message = error instanceof Error ? error.message : 'Failed to create item';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
