import { openDB, IDBPDatabase } from "idb";
import type { JournalEntry, MoodCheckIn, Settings, SyncQueueItem } from "./types";

// IndexedDB schema names
const DB_NAME = "clarity-db";
const DB_VERSION = 1;

export type DBSchema = {
  moods: MoodCheckIn;
  entries: JournalEntry;
  settings: Settings;
  syncQueue: SyncQueueItem;
};

let dbPromise: Promise<IDBPDatabase<any>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
  upgrade(db: IDBPDatabase) {
        if (!db.objectStoreNames.contains("moods")) {
          const store = db.createObjectStore("moods", { keyPath: "id" });
          store.createIndex("by_timestamp", "timestamp");
        }
        if (!db.objectStoreNames.contains("entries")) {
          const store = db.createObjectStore("entries", { keyPath: "id" });
          store.createIndex("by_createdAt", "createdAt");
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("syncQueue")) {
          const store = db.createObjectStore("syncQueue", { keyPath: "id" });
          store.createIndex("by_createdAt", "createdAt");
        }
      },
    });
  }
  return dbPromise;
}

// Convenience helpers
export async function putMood(mood: MoodCheckIn) {
  const db = await getDB();
  await db.put("moods", mood);
}

export async function putEntry(entry: JournalEntry) {
  const db = await getDB();
  await db.put("entries", entry);
}

export async function getRecentEntries(limit = 10) {
  const db = await getDB();
  const tx = db.transaction("entries", "readonly");
  const idx = tx.store.index("by_createdAt");
  const items: JournalEntry[] = [];
  let cursor = await idx.openCursor(null, "prev");
  while (cursor && items.length < limit) {
    items.push(cursor.value as JournalEntry);
    cursor = await cursor.continue();
  }
  await tx.done;
  return items;
}

export async function getAllEntries() {
  const db = await getDB();
  return db.getAll("entries") as Promise<JournalEntry[]>;
}

export async function getEntryById(id: string) {
  const db = await getDB();
  return (await db.get("entries", id)) as JournalEntry | undefined;
}

export async function updateEntry(entry: JournalEntry) {
  const db = await getDB();
  entry.updatedAt = Date.now();
  await db.put("entries", entry);
}

export async function deleteEntry(id: string) {
  const db = await getDB();
  await db.delete("entries", id);
}

export async function getAllMoods() {
  const db = await getDB();
  return db.getAll("moods");
}

export async function getSettings() {
  const db = await getDB();
  return (await db.get("settings", "settings")) as Settings | undefined;
}

export async function saveSettings(settings: Settings) {
  const db = await getDB();
  await db.put("settings", settings);
}

export async function queueSync(item: SyncQueueItem) {
  const db = await getDB();
  await db.put("syncQueue", item);
}

export async function getSyncQueue() {
  const db = await getDB();
  return db.getAll("syncQueue");
}

export async function clearSyncItem(id: string) {
  const db = await getDB();
  await db.delete("syncQueue", id);
}
