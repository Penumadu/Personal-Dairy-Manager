import { useState, useEffect, useCallback } from 'react';
import { Item, ItemFormData } from '@/types';
import {
  subscribeToItems,
  createItem,
  updateItem,
  deleteItem,
  toggleFavorite,
  toggleArchive,
  markReminderSent,
} from '@/lib/firestore';
import { toast } from 'sonner';

interface ItemsSnapshotState {
  loadedUserId: string | null;
  items: Item[];
}

export function useItems(userId: string | null) {
  const [state, setState] = useState<ItemsSnapshotState>({
    loadedUserId: null,
    items: [],
  });

  useEffect(() => {
    if (!userId) return;

    let active = true;
    const unsubscribe = subscribeToItems(
      userId,
      (nextItems) => {
        if (active) {
          setState({ loadedUserId: userId, items: nextItems });
        }
      },
      (error) => {
        console.error('Error subscribing to items:', error);
        if (active) {
          setState((prev) => ({
            loadedUserId: userId,
            items: prev.loadedUserId === userId ? prev.items : [],
          }));
          toast.error('Failed to sync items');
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId]);

  const loading = Boolean(userId) && state.loadedUserId !== userId;
  const items = userId && state.loadedUserId === userId ? state.items : [];

  const addItem = useCallback(
    async (data: ItemFormData) => {
      if (!userId) return;
      try {
        await createItem(userId, data);
        toast.success('Entry saved');
      } catch (error) {
        console.error('Error adding item:', error);
        toast.error('Failed to save entry');
        throw error;
      }
    },
    [userId]
  );

  const editItem = useCallback(
    async (itemId: string, data: Partial<Item>) => {
      if (!userId) return;
      try {
        await updateItem(userId, itemId, data);
        toast.success('Entry updated');
      } catch (error) {
        console.error('Error updating item:', error);
        toast.error('Failed to update entry');
        throw error;
      }
    },
    [userId]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!userId) return;
      try {
        await deleteItem(userId, itemId);
        toast.success('Entry deleted');
      } catch (error) {
        console.error('Error deleting item:', error);
        toast.error('Failed to delete entry');
        throw error;
      }
    },
    [userId]
  );

  const toggleItemFavorite = useCallback(
    async (itemId: string, fav: boolean) => {
      if (!userId) return;
      try {
        await toggleFavorite(userId, itemId, fav);
      } catch (error) {
        console.error('Error toggling favorite:', error);
        toast.error('Failed to update favorite');
      }
    },
    [userId]
  );

  const toggleItemArchive = useCallback(
    async (itemId: string, arc: boolean) => {
      if (!userId) return;
      try {
        await toggleArchive(userId, itemId, arc);
        toast.success(arc ? 'Moved to archive' : 'Restored to library');
      } catch (error) {
        console.error('Error toggling archive:', error);
        toast.error('Failed to update archive status');
      }
    },
    [userId]
  );

  const sendReminderNow = useCallback(
    async (item: Item) => {
      if (!userId) return;
      if (!item.reminderEmail && !item.reminderPhone) {
        toast.error('Add an email or phone number to this reminder first');
        return;
      }

      try {
        const res = await fetch('/api/reminders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: item.reminderPhone,
            email: item.reminderEmail,
            title: item.title,
            content: item.content,
          }),
        });
        const result = await res.json();
        if (!res.ok || !result.success) {
          const msg = Array.isArray(result.errors) ? result.errors.join('; ') : 'Failed to send reminder';
          toast.error(msg);
          return;
        }
        await markReminderSent(userId, item.id);
        toast.success('Reminder sent!');
      } catch (error) {
        console.error('Error sending reminder:', error);
        toast.error('Failed to send reminder');
      }
    },
    [userId]
  );

  return {
    items,
    loading,
    addItem,
    editItem,
    removeItem,
    toggleItemFavorite,
    toggleItemArchive,
    sendReminderNow,
  };
}
