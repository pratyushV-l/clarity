"use client";

import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./auth-provider";
import { getSettings } from "@/lib/db";
import { flushSyncQueue } from "@/lib/sync";

function SyncOnAuth() {
  const { user } = useAuth();
  useEffect(() => {
  if (!user) return;
  flushSyncQueue(user.id);
  const onOnline = () => flushSyncQueue(user.id);
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [user]);
  return null;
}

// Minimal theming without next-themes (React 19 compatible)
export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    (async () => {
      try {
        const s = await getSettings();
        if (s?.fontScale) {
          document.documentElement.style.setProperty("--app-font-scale", String(s.fontScale));
        }
      } catch {}
    })();
  }, []);

  // Register a simple service worker for basic PWA shell
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  if (!mounted) return <>{children}</>;
  return (
    <AuthProvider>
      <SyncOnAuth />
      {children}
    </AuthProvider>
  );
}
