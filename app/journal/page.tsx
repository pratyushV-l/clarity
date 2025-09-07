"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { putEntry, putMood } from "@/lib/db";
import type { Mood, MoodCheckIn, JournalEntry } from "@/lib/types";
import { pickPrompt } from "@/lib/prompts";
import { ProtectedGate } from "@/components/privacy/protected-gate";
import { getPrivacyMode } from "@/lib/privacy";
import { getActiveKey, encryptString } from "@/lib/encrypt";

const EMOJIS: { mood: Mood; label: string; emoji: string }[] = [
  { mood: "very_sad", label: "Very sad", emoji: "😢" },
  { mood: "sad", label: "Sad", emoji: "☹️" },
  { mood: "neutral", label: "Neutral", emoji: "😐" },
  { mood: "happy", label: "Happy", emoji: "🙂" },
  { mood: "very_happy", label: "Very happy", emoji: "😄" },
];

export default function JournalPage() {
  const [mood, setMood] = useState<Mood>("neutral");
  const [slider, setSlider] = useState(50);
  const [promptIdHistory, setPromptIdHistory] = useState<string[]>([]);
  const currentPrompt = useMemo(() => pickPrompt(mood, promptIdHistory), [mood, promptIdHistory]);

  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);

  // voice-to-text (optional, browser dependent)
  const recognitionRef = useRef<any>(null);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const r = new SpeechRecognition();
      r.lang = "en-US";
      r.continuous = false;
      r.interimResults = false;
      r.onresult = (e: any) => {
        const transcript = Array.from(e.results).map((res: any) => res[0].transcript).join(" ");
        setContent((prev) => (prev ? prev + "\n" : "") + transcript);
      };
      r.onend = () => setListening(false);
      recognitionRef.current = r;
    }
  }, []);

  // Autosave draft and restore
  useEffect(() => {
    const stored = localStorage.getItem("clarity:draft");
    if (stored) setContent(stored);
  }, []);
  useEffect(() => {
    const id = setTimeout(() => {
      if (content) localStorage.setItem("clarity:draft", content);
      else localStorage.removeItem("clarity:draft");
    }, 500);
    return () => clearTimeout(id);
  }, [content]);

  // Ctrl+S to save
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [content, slider, mood, images]);

  async function handleSave() {
    setSaving(true);
    try {
      const now = Date.now();
      const moodId = crypto.randomUUID();
  const isDecoy = getPrivacyMode() === "decoy";
  const moodRec: MoodCheckIn = { id: moodId, timestamp: now, mood, slider, isDecoy };
      await putMood(moodRec);

      const key = await getActiveKey();
      const safeContent = key ? await encryptString(content, key) : content;
      const entry: JournalEntry = {
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
        moodId,
        content: safeContent,
        images,
        isDecoy,
      };
      await putEntry(entry);

      setSavedMsg("Saved locally. You can enable sync later.");
  setContent("");
  setImages([]);
  localStorage.removeItem("clarity:draft");
      setPromptIdHistory((h) => [...h, currentPrompt.id].slice(-10));
    } catch (e) {
      console.error(e);
      setSavedMsg("Couldn't save. Try again.");
    } finally {
      setSaving(false);
      setTimeout(() => setSavedMsg(null), 3000);
    }
  }
  async function onPickImages(files: FileList | null) {
    if (!files) return;
    const next: string[] = [];
    for (const f of Array.from(files).slice(0, 4)) {
      const buf = await f.arrayBuffer();
      const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      next.push(`data:${f.type};base64,${b64}`);
    }
    setImages((prev) => [...prev, ...next].slice(0, 4));
  }

  function toggleListening() {
    const r = recognitionRef.current;
    if (!r) return;
    if (listening) {
      r.stop();
    } else {
      setListening(true);
      r.start();
    }
  }

  return (
    <ProtectedGate>
  <section className="max-w-5xl mx-auto px-4 py-8 grid gap-6 md:grid-cols-3">
      <header>
        <h1 className="text-2xl font-semibold">Journal</h1>
  <p className="text-sm text-black/70">Check in with your mood and write with a gentle prompt.</p>
      </header>

  <div className="grid gap-4 md:col-span-2" aria-labelledby="mood-label">
        <div className="flex items-center gap-2 flex-wrap">
          <span id="mood-label" className="text-sm font-medium">Mood:</span>
      {EMOJIS.map((m) => (
            <button
              key={m.mood}
              className={`btn ${mood === m.mood ? "mint" : ""}`}
        aria-pressed={mood === m.mood}
        aria-label={m.label}
              onClick={() => setMood(m.mood)}
            >
              <span role="img" aria-label={m.label}>{m.emoji}</span>
            </button>
          ))}
        </div>
        <label className="grid gap-2">
          <span className="text-sm font-medium">How intense is it? ({slider})</span>
          <input type="range" min={0} max={100} value={slider} onChange={(e) => setSlider(Number(e.target.value))} />
        </label>
      </div>

        <div className="grid gap-2">
          <div className="card p-4">
            <p className="text-sm text-black/70">Prompt</p>
            <p className="mt-1">{currentPrompt.text}</p>
          </div>
        <label className="grid gap-2">
          <span className="text-sm font-medium">Your entry</span>
          <textarea
            rows={10}
            className="w-full rounded-lg border border-black/10 p-3 bg-white/70 shadow-sm"
            placeholder="Write as little or as much as you like…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Images (optional)</label>
            <input type="file" accept="image/*" multiple onChange={(e) => onPickImages(e.target.files)} />
            {images.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {images.map((src, i) => (
                  <img key={i} src={src} alt="attachment" className="w-full h-20 object-cover rounded-md border border-black/10" />
                ))}
              </div>
            )}
          </div>
        <div className="flex gap-2">
          <button className="btn ghost hover-lift transition-base" onClick={toggleListening}>
            {listening ? "Stop voice" : "Voice to text"}
          </button>
          <button
            className="btn primary disabled:opacity-50 hover-lift transition-base"
            onClick={handleSave}
            disabled={saving || (!content && !slider && !mood)}
          >
            {saving ? "Saving…" : "Save entry"}
          </button>
        </div>
  {savedMsg && <p role="status" aria-live="polite" className="text-sm text-black/70">{savedMsg}</p>}
        {getPrivacyMode() === "decoy" && (
          <p className="text-xs text-black/60">Decoy mode is active. Entries will be saved to the decoy journal.</p>
        )}
      </div>
      <aside className="md:col-span-1 md:sticky md:top-20 grid gap-4 h-fit">
        <div className="card p-4">
          <h2 className="font-medium mb-1">Tips</h2>
          <ul className="text-sm muted list-disc pl-4 grid gap-1">
            <li>Short notes are fine. Just start.</li>
            <li>Use voice if typing feels hard.</li>
            <li>Save even tiny reflections.</li>
          </ul>
        </div>
      </aside>
  </section>
  </ProtectedGate>
  );
}
