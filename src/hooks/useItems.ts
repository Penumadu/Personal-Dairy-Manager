import { useState, useEffect, useCallback, useMemo } from 'react';
import { Item, ItemFormData } from '@/types';
import { auth } from '@/lib/firebase';
import { toast } from 'sonner';

interface ItemsState {
  loadedUserId: string | null;
  items: Item[];
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Not signed in');
  }
  const token = await currentUser.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers ?? {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`
    );
  }
  return data as T;
}

export function useItems(userId: string | null) {
  const [state, setState] = useState<ItemsState>({
    loadedUserId: null,
    items: [],
  });

  const fetchItems = useCallback(async (uid: string) => {
    try {
      const data = await apiRequest<{ items: Item[] }>('/api/items');
      setState({ loadedUserId: uid, items: data.items ?? [] });
    } catch (error) {
      console.error('Error loading items from Cloudflare D1:', error);
      setState((prev) => ({
        loadedUserId: uid,
        items: prev.loadedUserId === uid ? prev.items : [],
      }));
      const msg = error instanceof Error ? error.message : 'Failed to load items';
      toast.error(msg);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    (async () => {
      try {
        const data = await apiRequest<{ items: Item[] }>('/api/items');
        if (active) {
          setState({ loadedUserId: userId, items: data.items ?? [] });
        }
      } catch (error) {
        console.error('Error loading items from Cloudflare D1:', error);
        if (active) {
          setState((prev) => ({
            loadedUserId: userId,
            items: prev.loadedUserId === userId ? prev.items : [],
          }));
          const msg = error instanceof Error ? error.message : 'Failed to load items';
          toast.error(msg);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [userId]);

  const loading = Boolean(userId) && state.loadedUserId !== userId;
  const items = useMemo(
    () => (userId && state.loadedUserId === userId ? state.items : []),
    [userId, state]
  );

  const addItem = useCallback(
    async (data: ItemFormData) => {
      if (!userId) return;
      try {
        const res = await apiRequest<{ item: Item }>('/api/items', {
          method: 'POST',
          body: JSON.stringify(data),
        });
        if (res.item) {
          setState((prev) => ({
            loadedUserId: userId,
            items: [res.item, ...prev.items],
          }));
        } else {
          await fetchItems(userId);
        }
        toast.success('Entry saved');
      } catch (error) {
        console.error('Error adding item:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to save entry');
        throw error;
      }
    },
    [userId, fetchItems]
  );

  const editItem = useCallback(
    async (itemId: string, data: Partial<Item>) => {
      if (!userId) return;
      try {
        const res = await apiRequest<{ item: Item }>(`/api/items/${itemId}`, {
          method: 'PATCH',
          body: JSON.stringify(data),
        });
        if (res.item) {
          setState((prev) => ({
            loadedUserId: userId,
            items: prev.items.map((item) => (item.id === itemId ? res.item : item)),
          }));
        }
        toast.success('Entry updated');
      } catch (error) {
        console.error('Error updating item:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to update entry');
        throw error;
      }
    },
    [userId]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!userId) return;
      const previous = items;
      setState((prev) => ({
        loadedUserId: userId,
        items: prev.items.filter((item) => item.id !== itemId),
      }));
      try {
        await apiRequest(`/api/items/${itemId}`, { method: 'DELETE' });
        toast.success('Entry deleted');
      } catch (error) {
        setState({ loadedUserId: userId, items: previous });
        console.error('Error deleting item:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to delete entry');
        throw error;
      }
    },
    [userId, items]
  );

  const toggleItemFavorite = useCallback(
    async (itemId: string, fav: boolean) => {
      if (!userId) return;
      setState((prev) => ({
        loadedUserId: userId,
        items: prev.items.map((item) =>
          item.id === itemId ? { ...item, favorite: fav } : item
        ),
      }));
      try {
        const res = await apiRequest<{ item: Item }>(`/api/items/${itemId}`, {
          method: 'PATCH',
          body: JSON.stringify({ favorite: fav }),
        });
        if (res.item) {
          setState((prev) => ({
            loadedUserId: userId,
            items: prev.items.map((item) => (item.id === itemId ? res.item : item)),
          }));
        }
      } catch (error) {
        setState((prev) => ({
          loadedUserId: userId,
          items: prev.items.map((item) =>
            item.id === itemId ? { ...item, favorite: !fav } : item
          ),
        }));
        console.error('Error toggling favorite:', error);
        toast.error('Failed to update favorite');
      }
    },
    [userId]
  );

  const toggleItemArchive = useCallback(
    async (itemId: string, arc: boolean) => {
      if (!userId) return;
      setState((prev) => ({
        loadedUserId: userId,
        items: prev.items.map((item) =>
          item.id === itemId ? { ...item, archived: arc } : item
        ),
      }));
      try {
        const res = await apiRequest<{ item: Item }>(`/api/items/${itemId}`, {
          method: 'PATCH',
          body: JSON.stringify({ archived: arc }),
        });
        if (res.item) {
          setState((prev) => ({
            loadedUserId: userId,
            items: prev.items.map((item) => (item.id === itemId ? res.item : item)),
          }));
        }
        toast.success(arc ? 'Moved to archive' : 'Restored to library');
      } catch (error) {
        setState((prev) => ({
          loadedUserId: userId,
          items: prev.items.map((item) =>
            item.id === itemId ? { ...item, archived: !arc } : item
          ),
        }));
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
          const msg = Array.isArray(result.errors)
            ? result.errors.join('; ')
            : 'Failed to send reminder';
          toast.error(msg);
          return;
        }
        const updated = await apiRequest<{ item: Item }>(`/api/items/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ reminderSent: true }),
        });
        if (updated.item) {
          setState((prev) => ({
            loadedUserId: userId,
            items: prev.items.map((i) => (i.id === item.id ? updated.item : i)),
          }));
        }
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
