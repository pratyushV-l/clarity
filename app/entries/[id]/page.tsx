"use client";

import { useEffect, useState } from "react";
import { getEntryById, updateEntry, deleteEntry } from "@/lib/db";
import { useRouter } from "next/navigation";
import { ProtectedGate } from "@/components/privacy/protected-gate";
import { getActiveKey, decryptString, encryptString } from "@/lib/encrypt";

export default function EntryPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const id = params.id;
  const [content, setContent] = useState("");
  const [createdAt, setCreatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const e = await getEntryById(id);
      if (!e) { router.replace("/dashboard"); return; }
      const key = await getActiveKey();
      const text = key ? await decryptString(e.content, key) : e.content;
      setContent(text);
      setCreatedAt(e.createdAt);
      setLoading(false);
    })();
  }, [id, router]);

  async function onSave() {
    setSaving(true);
    try {
      const e = await getEntryById(id);
      if (!e) return;
      const key = await getActiveKey();
      e.content = key ? await encryptString(content, key) : content;
      await updateEntry(e);
      router.push("/dashboard");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    await deleteEntry(id);
    router.push("/dashboard");
  }

  if (loading) return null;
  return (
    <ProtectedGate>
      <section className="max-w-3xl mx-auto px-4 py-8 grid gap-4">
        <header>
          <h1 className="text-2xl font-semibold">Edit entry</h1>
          {createdAt && (
            <p className="text-sm text-black/60">{new Date(createdAt).toLocaleString()}</p>
          )}
        </header>
        <textarea
          rows={12}
          className="w-full rounded-lg border border-black/10 p-3 bg-white/70 shadow-sm"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <div className="flex gap-2">
          <button className="btn primary" onClick={onSave} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          <button className="btn" onClick={() => router.back()}>Cancel</button>
          <button className="btn" onClick={onDelete}>Delete</button>
        </div>
      </section>
    </ProtectedGate>
  );
}
