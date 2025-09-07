"use client";

import { useEffect, useState } from "react";
import { getSettings, saveSettings, getAllEntries, getAllMoods, getDB } from "@/lib/db";
import { useAuth } from "@/components/auth-provider";
import { ENABLE_SUPABASE } from "@/lib/supabase";
import { flushSyncQueue } from "@/lib/sync";
import { sha256Hex } from "@/lib/crypto";
import { ProtectedGate } from "@/components/privacy/protected-gate";
import { getPrivacyMode, setPrivacyMode } from "@/lib/privacy";

export default function SettingsPage() {
  const { user, signInWithProvider, signOut } = useAuth();
  const [hasPass, setHasPass] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [decoy, setDecoy] = useState(getPrivacyMode() === "decoy");
  const [bio, setBio] = useState(false);

  useEffect(() => {
    (async () => {
  const s = await getSettings();
  setHasPass(Boolean(s?.passcodeHash));
  setBio(Boolean(s?.useBiometrics));
    })();
  }, []);

  async function setPasscode(p1: string, p2: string) {
    if (p1.length < 4 || p1 !== p2) {
      setStatus("Passcodes must match and be 4+ digits.");
      return;
    }
  const existing = await getSettings();
  const s = existing ?? { id: "settings", theme: "system", fontScale: 1 };
  s.passcodeHash = await sha256Hex(p1);
  await saveSettings(s);
    setHasPass(true);
    setStatus("Passcode set.");
  }

  async function clearPasscode() {
    const existing = await getSettings();
    const s = (existing ?? { id: "settings", theme: "system", fontScale: 1 });
    delete (s as any).passcodeHash;
    await saveSettings(s);
    setHasPass(false);
    setStatus("Passcode removed.");
  }

  function toggleDecoy(enabled: boolean) {
    setDecoy(enabled);
    setPrivacyMode(enabled ? "decoy" : "real");
  }

  async function toggleBiometrics(enabled: boolean) {
    setBio(enabled);
    const existing = await getSettings();
    const s = existing ?? { id: "settings", theme: "system", fontScale: 1 };
    s.useBiometrics = enabled;
    await saveSettings(s);
  }

  async function exportData() {
    const [entries, moods, settings] = await Promise.all([
      getAllEntries(),
      getAllMoods(),
      getSettings(),
    ]);
    const data = { entries, moods, settings };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clarity-export-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importData(file: File) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data) return;
      const db = await getDB();
      const tx = db.transaction(["entries", "moods", "settings"], "readwrite");
      if (Array.isArray(data.moods)) {
        const store = tx.objectStore("moods");
        for (const m of data.moods) await store.put(m);
      }
      if (Array.isArray(data.entries)) {
        const store = tx.objectStore("entries");
        for (const e of data.entries) await store.put(e);
      }
      if (data.settings && typeof data.settings === "object") {
        await tx.objectStore("settings").put({ ...data.settings, id: "settings" });
        if (data.settings.fontScale) {
          document.documentElement.style.setProperty("--app-font-scale", String(data.settings.fontScale));
        }
      }
      await tx.done;
      setStatus("Import completed.");
    } catch {
      setStatus("Import failed. Invalid file.");
    }
  }

  async function setFontScale(v: number) {
    const existing = await getSettings();
    const s = existing ?? { id: "settings", theme: "system", fontScale: 1 } as any;
    s.fontScale = v;
    await saveSettings(s);
    document.documentElement.style.setProperty("--app-font-scale", String(v));
    setStatus(`Font size set to ${Math.round(v * 100)}%`);
  }

  return (
    <ProtectedGate>
      <section className="max-w-3xl mx-auto px-4 py-8 grid gap-6">
        <header>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-sm text-black/70">Privacy and personalization</p>
        </header>

  <div className="card p-4 grid gap-3">
          <h2 className="font-medium">App lock</h2>
          {hasPass ? (
            <button onClick={clearPasscode} className="btn rose">Remove passcode</button>
          ) : (
            <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget as HTMLFormElement); setPasscode(String(fd.get("p1")||""), String(fd.get("p2")||"")); }}>
              <label className="grid gap-1">
                <span className="text-sm">New passcode</span>
                <input name="p1" inputMode="numeric" pattern="[0-9]*" className="border rounded px-2 py-1" />
              </label>
              <label className="grid gap-1">
                <span className="text-sm">Confirm passcode</span>
                <input name="p2" inputMode="numeric" pattern="[0-9]*" className="border rounded px-2 py-1" />
              </label>
              <button type="submit" className="mt-1 btn primary">Set passcode</button>
            </form>
          )}
          {status && <p className="text-sm text-black/70">{status}</p>}
        </div>

    <div className="card p-4 grid gap-2">
          <h2 className="font-medium">Biometric unlock</h2>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={bio} onChange={(e) => toggleBiometrics(e.target.checked)} />
            <span>Allow biometrics (WebAuthn)</span>
          </label>
          <p className="text-sm text-black/70">Use device biometrics to unlock protected areas (browser support required).</p>
        </div>

    <div className="card p-4 grid gap-2">
          <h2 className="font-medium">Decoy journal</h2>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={decoy} onChange={(e) => toggleDecoy(e.target.checked)} />
            <span>Enable decoy mode</span>
          </label>
          <p className="text-sm text-black/70">When enabled, new entries go to a harmless decoy journal for privacy under pressure.</p>
        </div>

          <div className="card p-4 grid gap-2">
          <h2 className="font-medium">Cloud sync</h2>
          {!ENABLE_SUPABASE ? (
            <p className="text-sm text-black/70">Cloud sync is disabled in this build.</p>
          ) : user ? (
            <div className="grid gap-2">
              <p className="text-sm">Signed in as {user.email || user.id}</p>
              <div className="flex gap-2">
                <button className="btn" onClick={() => flushSyncQueue(user.id)}>Sync now</button>
                <button className="btn ghost" onClick={signOut}>Sign out</button>
              </div>
            </div>
          ) : (
            <div className="grid gap-2">
              <p className="text-sm text-black/70">Sign in to enable backup across devices.</p>
              <button className="btn primary" onClick={signInWithProvider}>Sign in with Google</button>
            </div>
          )}
        </div>

        <div className="card p-4 grid gap-2">
          <h2 className="font-medium">Typography</h2>
          <label className="grid gap-1">
            <span className="text-sm">Font size</span>
            <input
              type="range"
              min={0.9}
              max={1.3}
              step={0.05}
              defaultValue={1}
              onChange={(e) => setFontScale(Number(e.target.value))}
            />
          </label>
          <p className="text-sm text-black/70">Adjust overall text size for comfort.</p>
        </div>

        <div className="card p-4 grid gap-2">
            <h2 className="font-medium">Data</h2>
            <div className="flex gap-2">
              <button className="btn" onClick={exportData}>Export JSON</button>
              <label className="btn ghost cursor-pointer">
                Import JSON
                <input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files && importData(e.target.files[0])} />
              </label>
            </div>
            <p className="text-sm text-black/70">Export a backup or import data you saved earlier.</p>
          </div>
      </section>
    </ProtectedGate>
  );
}
