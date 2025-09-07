"use client";

import { useEffect, useMemo, useState } from "react";
import { getAllMoods, getRecentEntries } from "@/lib/db";
import Link from "next/link";
import { ProtectedGate } from "@/components/privacy/protected-gate";
import type { MoodCheckIn, JournalEntry } from "@/lib/types";
import { Line } from "react-chartjs-2";
import { getActiveKey, decryptString } from "@/lib/encrypt";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

function calcStreak(entries: JournalEntry[]): number {
  if (entries.length === 0) return 0;
  // Sort by day
  const days = new Set(entries.map((e) => new Date(e.createdAt).toDateString()));
  let streak = 0;
  let d = new Date();
  while (days.has(d.toDateString())) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export default function DashboardPage() {
  const [moods, setMoods] = useState<MoodCheckIn[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      setMoods(await getAllMoods());
      const raw = await getRecentEntries(20);
      const key = await getActiveKey();
      if (key) {
        const dec = await Promise.all(
          raw.map(async (e) => ({ ...e, content: await decryptString(e.content, key) }))
        );
        setEntries(dec);
      } else {
        setEntries(raw);
      }
    })();
  }, []);

  const realMoods = moods.filter((m) => !m.isDecoy);
  const realEntries = entries.filter((e) => !e.isDecoy);
  const filtered = useMemo(() => {
    if (!q) return realEntries;
    const t = q.toLowerCase();
    return realEntries.filter((e) => (e.content || "").toLowerCase().includes(t));
  }, [q, realEntries]);
  const labels = realMoods
    .slice()
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((m) => new Date(m.timestamp).toLocaleDateString());
  const data = realMoods
    .slice()
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((m) => m.slider);

  const lineData = {
    labels,
    datasets: [
      {
        label: "Mood intensity",
        data,
        fill: true,
        borderColor: "#8884d8",
        backgroundColor: "rgba(136,132,216,0.2)",
        tension: 0.3,
        pointRadius: 2,
      },
    ],
  };

  return (
    <ProtectedGate>
  <section className="max-w-5xl mx-auto px-4 py-8 grid gap-6">
      <header>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
  <p className="text-sm text-black/70">Your recent moods and entries, summarized.</p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
  <div className="card p-4 md:col-span-2">
          <h2 className="font-medium mb-2">Mood over time</h2>
          {realMoods.length > 1 ? (
            <Line data={lineData} options={{ responsive: true, maintainAspectRatio: false }} height={220} />
          ) : (
            <p className="text-sm text-black/70">Not enough data yet. Log a few moods.</p>
          )}
        </div>
  <div className="card p-4">
          <h2 className="font-medium mb-2">Streak</h2>
          <p className="text-4xl font-bold">{calcStreak(realEntries)}<span className="text-base font-normal"> days</span></p>
          <p className="mt-1 text-sm text-black/70">Keep the chain going with small check-ins.</p>
        </div>
      </div>

  <div className="card p-4">
        <h2 className="font-medium mb-3">Recent entries</h2>
    <div className="mb-3">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="w-full rounded-md border border-black/10 p-2"
        placeholder="Search entries..."
      />
    </div>
    {filtered.length === 0 ? (
      <p className="text-sm text-black/70">No entries yet.</p>
        ) : (
          <ul className="grid gap-3">
      {filtered.map((e) => (
              <li key={e.id} className="card p-3">
                <p className="text-xs text-black/60">{new Date(e.createdAt).toLocaleString()}</p>
                <Link href={`/entries/${e.id}`} className="mt-1 block hover:underline">
                  {e.content.length > 240 ? e.content.slice(0, 240) + "…" : e.content}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      </section>
    </ProtectedGate>
  );
}
