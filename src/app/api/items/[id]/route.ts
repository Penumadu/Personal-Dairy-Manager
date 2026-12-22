import { NextRequest, NextResponse } from 'next/server';
import { queryD1, rowToItem, type ItemRow } from '@/lib/d1';
import { verifyFirebaseRequest } from '@/lib/server-auth';
import type { ItemType } from '@/types';

const VALID_TYPES = new Set<ItemType>(['url', 'note', 'youtube', 'reminder']);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyFirebaseRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;

    const setClauses: string[] = [];
    const params: unknown[] = [];

    if ('type' in body) {
      if (!VALID_TYPES.has(body.type as ItemType)) {
        return NextResponse.json({ error: 'Invalid item type' }, { status: 400 });
      }
      setClauses.push('type = ?');
      params.push(body.type);
    }

    if ('title' in body && typeof body.title === 'string') {
      setClauses.push('title = ?');
      params.push(body.title.trim());
    }

    if ('content' in body && typeof body.content === 'string') {
      setClauses.push('content = ?');
      params.push(body.content.trim());
    }

    if ('tags' in body && Array.isArray(body.tags)) {
      const cleanTags = body.tags.filter(
        (t): t is string => typeof t === 'string' && t.trim().length > 0
      );
      setClauses.push('tags = ?');
      params.push(JSON.stringify(cleanTags));
    }

    if ('favorite' in body && typeof body.favorite === 'boolean') {
      setClauses.push('favorite = ?');
      params.push(body.favorite ? 1 : 0);
    }

    if ('archived' in body && typeof body.archived === 'boolean') {
      setClauses.push('archived = ?');
      params.push(body.archived ? 1 : 0);
    }

    if ('reminderSent' in body && typeof body.reminderSent === 'boolean') {
      setClauses.push('reminder_sent = ?');
      params.push(body.reminderSent ? 1 : 0);
    }

    if ('reminderDate' in body) {
      setClauses.push('reminder_date = ?');
      params.push(
        typeof body.reminderDate === 'string' && body.reminderDate.trim()
          ? body.reminderDate.trim()
          : null
      );
    }

    if ('reminderPhone' in body) {
      setClauses.push('reminder_phone = ?');
      params.push(
        typeof body.reminderPhone === 'string' && body.reminderPhone.trim()
          ? body.reminderPhone.trim()
          : null
      );
    }

    if ('reminderEmail' in body) {
      setClauses.push('reminder_email = ?');
      params.push(
        typeof body.reminderEmail === 'string' && body.reminderEmail.trim()
          ? body.reminderEmail.trim()
          : null
      );
    }

    if ('metadata' in body) {
      setClauses.push('metadata = ?');
      params.push(
        body.metadata &&
          typeof body.metadata === 'object' &&
          Object.keys(body.metadata as Record<string, unknown>).length > 0
          ? JSON.stringify(body.metadata)
          : null
      );
    }

    if (setClauses.length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    setClauses.push('updated_at = ?');
    params.push(new Date().toISOString());

    params.push(id, user.uid);

    await queryD1(
      `UPDATE items SET ${setClauses.join(', ')} WHERE id = ? AND user_id = ?`,
      params
    );

    const rows = await queryD1<ItemRow>(
      `SELECT * FROM items WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, user.uid]
    );

    if (!rows[0]) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({ item: rowToItem(rows[0]) });
  } catch (error) {
    console.error('PATCH /api/items/[id] error:', error);
    const message = error instanceof Error ? error.message : 'Failed to update item';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyFirebaseRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    await queryD1(`DELETE FROM items WHERE id = ? AND user_id = ?`, [id, user.uid]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/items/[id] error:', error);
    const message = error instanceof Error ? error.message : 'Failed to delete item';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
