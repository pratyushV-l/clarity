"use client";

import { useEffect, useState } from "react";

export type PrivacyMode = "real" | "decoy";

const KEY = "clarity:mode";

export function getPrivacyMode(): PrivacyMode {
  if (typeof window === "undefined") return "real";
  const v = window.sessionStorage.getItem(KEY);
  return (v as PrivacyMode) || "real";
}

export function setPrivacyMode(mode: PrivacyMode) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(KEY, mode);
}

export function usePrivacyMode() {
  const [mode, setMode] = useState<PrivacyMode>("real");
  useEffect(() => {
    setMode(getPrivacyMode());
    const handler = () => setMode(getPrivacyMode());
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);
  return mode;
}
