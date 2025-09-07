"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getSupabase, ENABLE_SUPABASE } from "@/lib/supabase";

type Ctx = {
  user: { id: string; email?: string | null } | null;
  signInWithProvider: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Ctx>({ user: null, async signInWithProvider() {}, async signOut() {} });

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ id: string; email?: string | null } | null>(null);
  const supabase = useMemo(() => getSupabase(), []);

  useEffect(() => {
    if (!ENABLE_SUPABASE || !supabase) return;
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user ? { id: data.user.id, email: data.user.email } : null);
  const { data: listener } = supabase.auth.onAuthStateChange((event: string, session: any) => {
        const u = session?.user;
        setUser(u ? { id: u.id, email: u.email } : null);
      });
      return () => listener.subscription.unsubscribe();
    };
    const cleanupPromise = init();
    return () => { cleanupPromise.then((cleanup) => cleanup && (cleanup as any)()); };
  }, [supabase]);

  async function signInWithProvider() {
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({ provider: "google" });
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  return (
    <AuthContext.Provider value={{ user, signInWithProvider, signOut }}>{children}</AuthContext.Provider>
  );
}
