import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  Timestamp,
  QueryConstraint,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { Item, ItemFormData, ItemType } from '@/types';
import { toDate } from './items';

const ITEMS_COLLECTION = 'items';

function getDb() {
  if (!db) throw new Error('Firebase not initialized');
  return db;
}

function sortItemsDesc(items: Item[]): Item[] {
  return items.sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime());
}

/** Subscribe to all items for a user in real time (latency-compensated via Firestore cache) */
export function subscribeToItems(
  userId: string,
  onData: (items: Item[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = getDb();
  const itemsRef = collection(firestore, `users/${userId}/${ITEMS_COLLECTION}`);
  return onSnapshot(
    itemsRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Item));
      onData(sortItemsDesc(items));
    },
    (error) => {
      onError(error);
    }
  );
}

export async function createItem(userId: string, data: ItemFormData): Promise<string> {
  const firestore = getDb();
  const itemsRef = collection(firestore, `users/${userId}/${ITEMS_COLLECTION}`);

  const reminderDate =
    data.reminderDate instanceof Date
      ? Timestamp.fromDate(data.reminderDate as unknown as Date)
      : data.reminderDate ?? null;

  const payload: Record<string, unknown> = {
    type: data.type,
    title: data.title,
    content: data.content,
    tags: data.tags ?? [],
    userId,
    favorite: false,
    archived: false,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    reminderSent: false,
  };

  if (reminderDate) payload.reminderDate = reminderDate;
  if (data.reminderPhone) payload.reminderPhone = data.reminderPhone;
  if (data.reminderEmail) payload.reminderEmail = data.reminderEmail;
  if (data.metadata && Object.keys(data.metadata).length > 0) {
    payload.metadata = data.metadata;
  }

  const docRef = await addDoc(itemsRef, payload);
  return docRef.id;
}

export async function updateItem(userId: string, itemId: string, data: Partial<Item>): Promise<void> {
  const firestore = getDb();
  const itemRef = doc(firestore, `users/${userId}/${ITEMS_COLLECTION}`, itemId);

  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) {
      payload[key] = deleteField();
    } else if (key === 'reminderDate' && value instanceof Date) {
      payload[key] = Timestamp.fromDate(value);
    } else {
      payload[key] = value;
    }
  }

  payload.updatedAt = Timestamp.now();
  await updateDoc(itemRef, payload);
}

export async function deleteItem(userId: string, itemId: string): Promise<void> {
  const firestore = getDb();
  const itemRef = doc(firestore, `users/${userId}/${ITEMS_COLLECTION}`, itemId);
  await deleteDoc(itemRef);
}

export async function getItem(userId: string, itemId: string): Promise<Item | null> {
  const firestore = getDb();
  const itemRef = doc(firestore, `users/${userId}/${ITEMS_COLLECTION}`, itemId);
  const docSnap = await getDoc(itemRef);
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Item;
}

export async function getItems(
  userId: string,
  options?: {
    type?: ItemType;
    archived?: boolean;
    favorite?: boolean;
    search?: string;
    tags?: string[];
  }
): Promise<Item[]> {
  const constraints: QueryConstraint[] = [];

  if (options?.type) {
    constraints.push(where('type', '==', options.type));
  }
  if (options?.archived !== undefined) {
    constraints.push(where('archived', '==', options.archived));
  }
  if (options?.favorite) {
    constraints.push(where('favorite', '==', true));
  }

  const firestore = getDb();
  const itemsRef = collection(firestore, `users/${userId}/${ITEMS_COLLECTION}`);
  const q = query(itemsRef, ...constraints);
  const snapshot = await getDocs(q);

  let items = sortItemsDesc(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Item)));

  if (options?.search) {
    const search = options.search.toLowerCase();
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(search) ||
        item.content.toLowerCase().includes(search) ||
        item.tags.some((tag) => tag.toLowerCase().includes(search))
    );
  }

  if (options?.tags?.length) {
    items = items.filter((item) => options.tags!.some((tag) => item.tags.includes(tag)));
  }

  return items;
}

export async function toggleFavorite(userId: string, itemId: string, favorite: boolean): Promise<void> {
  await updateItem(userId, itemId, { favorite });
}

export async function toggleArchive(userId: string, itemId: string, archived: boolean): Promise<void> {
  await updateItem(userId, itemId, { archived });
}

export async function markReminderSent(userId: string, itemId: string): Promise<void> {
  await updateItem(userId, itemId, { reminderSent: true });
}
