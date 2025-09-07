"use client";

import { getSupabase, ENABLE_SUPABASE } from "./supabase";
import { getSyncQueue, clearSyncItem } from "./db";

export async function flushSyncQueue(uid: string) {
  if (!ENABLE_SUPABASE) return;
  const supabase = getSupabase();
  if (!supabase) return;
  const queue = await getSyncQueue();
  for (const item of queue) {
    try {
      if (item.type === "mood") {
        const { error } = await supabase.from("moods").upsert({ id: item.id, uid, ...item.payload });
        if (!error) await clearSyncItem(item.id);
      } else if (item.type === "entry") {
        const { error } = await supabase.from("entries").upsert({ id: item.id, uid, ...item.payload });
        if (!error) await clearSyncItem(item.id);
      }
    } catch (e) {
      console.error("Sync failed for", item.id, e);
    }
  }
}
