"use client";

import { useEffect, useRef, useState } from "react";
import { getSettings, saveSettings } from "@/lib/db";
import type { Settings } from "@/lib/types";
import { sha256Hex } from "@/lib/crypto";
import { deriveKey, setActiveKey } from "@/lib/encrypt";

export function ProtectedGate({ children }: { children: React.ReactNode }) {
  const DEFAULT_PASSCODE = "wellbeing";
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useBiometrics, setUseBiometrics] = useState(false);
  const setupFormRef = useRef<HTMLFormElement | null>(null);
  const unlockFormRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      if (!s || !s.passcodeHash) {
        // Initialize with default hardcoded passcode
        const hash = await sha256Hex(DEFAULT_PASSCODE);
        const settings: Settings = s
          ? { ...s, passcodeHash: hash }
          : { id: "settings", theme: "system", fontScale: 1, passcodeHash: hash } as Settings;
        await saveSettings(settings);
        // Derive and cache key, unlock immediately
        const salt = btoa("clarity-static-salt");
        const key = await deriveKey(DEFAULT_PASSCODE, salt);
        setActiveKey(key);
        setUnlocked(true);
        setNeedsSetup(false);
        setUseBiometrics(Boolean(settings.useBiometrics));
        setLoading(false);
        return;
      }
      setUseBiometrics(Boolean(s?.useBiometrics));
      setLoading(false);
    })();
  }, []);

  async function setPasscode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = setupFormRef.current;
    if (!form) return;
    const fd = new FormData(form);
    const a = fd.get("a") as string;
    const b = fd.get("b") as string;
    if (!a || a !== b) {
      setError("Passcodes must match.");
      return;
    }
  const hash = await sha256Hex(a);
    const settings: Settings = {
      id: "settings",
      theme: "system",
      fontScale: 1,
      passcodeHash: hash,
    };
    await saveSettings(settings);
  // Derive and cache encryption key from passcode with a static salt (client-only). In production, use per-user random salt.
  const salt = btoa("clarity-static-salt");
  const key = await deriveKey(a, salt);
  setActiveKey(key);
    setNeedsSetup(false);
    setUnlocked(true);
  }

  async function unlock(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const s = (await getSettings())!;
    const form = unlockFormRef.current;
    if (!form) return;
    const fd = new FormData(form);
    const p = String(fd.get("p") || "").trim();
    const hash = await sha256Hex(p);
    if (s.passcodeHash === hash) {
      const salt = btoa("clarity-static-salt");
      const key = await deriveKey(p, salt);
      setActiveKey(key);
      setUnlocked(true);
    } else if (p === DEFAULT_PASSCODE) {
      // Accept default fallback and reset stored passcode to default
      const newHash = await sha256Hex(DEFAULT_PASSCODE);
      await saveSettings({ ...(s as any), passcodeHash: newHash });
      const salt = btoa("clarity-static-salt");
      const key = await deriveKey(DEFAULT_PASSCODE, salt);
      setActiveKey(key);
      setUnlocked(true);
    } else setError("Incorrect passcode.");
  }

  if (loading) return null;
  if (unlocked) return <>{children}</>;
  if (needsSetup) {
    return (
  <section className="max-w-md mx-auto px-4 py-8 grid gap-4 card">
        <h1 className="text-xl font-semibold">Set a passcode</h1>
  <p className="text-sm text-black/70">Protect your journal with a simple app lock. You can change this later in settings.</p>
        <form ref={setupFormRef} onSubmit={setPasscode} className="grid gap-3">
          <label className="grid gap-1">
            <span className="text-sm">Passcode</span>
            <input required name="a" type="password" className="rounded-md border border-black/10 p-2 bg-white/70" />
          </label>
          <label className="grid gap-1">
            <span className="text-sm">Confirm passcode</span>
            <input required name="b" type="password" className="rounded-md border border-black/10 p-2 bg-white/70" />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="btn primary">Save</button>
        </form>
      </section>
    );
  }
  return (
  <section className="max-w-sm mx-auto px-4 py-8 grid gap-4 card">
      <h1 className="text-xl font-semibold">Unlock journal</h1>
      <form ref={unlockFormRef} onSubmit={unlock} className="grid gap-3">
        <label className="grid gap-1">
          <span className="text-sm">Passcode</span>
          <input name="p" type="password" className="rounded-md border border-black/10 p-2 bg-white/70" />
        </label>
        {error && <p className="text-sm text-red-600" aria-live="polite">{error}</p>}
        <div className="flex gap-2">
          <button className="btn" type="submit">Unlock</button>
          {useBiometrics && (
            <button className="btn mint" type="button" onClick={async () => {
              try {
                if (!window.PublicKeyCredential) throw new Error("Biometrics not available");
                const cred: any = await navigator.credentials.get({ publicKey: { challenge: new Uint8Array(16), userVerification: "preferred" } });
                if (cred) setUnlocked(true);
              } catch (e: any) {
                setError(e?.message || "Biometric unlock failed");
              }
            }}>Use biometrics</button>
          )}
        </div>
      </form>
    </section>
  );
}
