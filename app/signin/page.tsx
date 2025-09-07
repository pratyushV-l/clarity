"use client";

import { useAuth } from "@/components/auth-provider";
import { ENABLE_SUPABASE } from "@/lib/supabase";

export default function SignInPage() {
  const { user, signInWithProvider, signOut } = useAuth();
  if (!ENABLE_SUPABASE) {
    return (
      <section className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <p className="text-sm mt-2">Authentication is disabled in this build.</p>
      </section>
    );
  }
  return (
    <section className="max-w-xl mx-auto px-4 py-8 grid gap-4">
      <h1 className="text-2xl font-semibold">Sign in</h1>
    {user ? (
        <div className="grid gap-2">
      <p>You are signed in as {user.email || user.id}</p>
          <button className="px-3 py-2 rounded-md border border-black/10" onClick={signOut}>Sign out</button>
        </div>
      ) : (
        <button className="btn primary" onClick={signInWithProvider}>Sign in with Google</button>
      )}
    </section>
  );
}
