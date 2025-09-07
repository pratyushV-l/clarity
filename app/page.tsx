export default function Home() {
  return (
  <section className="max-w-6xl mx-auto px-4 py-16 grid gap-12">
      <header className="text-center grid gap-3">
        <h1 className="text-5xl sm:text-6xl font-semibold tracking-tight">Thoughtful journaling, made simple</h1>
        <p className="mx-auto max-w-2xl text-lg text-black/70">
          A private space to reflect, track moods, and grow1 with an effortless flow and modern design.
        </p>
        <div className="flex items-center justify-center gap-3">
          <a className="btn primary hover-lift transition-base" href="/journal">Start journaling</a>
          <a className="btn ghost hover-lift transition-base" href="/dashboard">View dashboard</a>
        </div>
      </header>

      <section className="grid gap-6 sm:grid-cols-3">
        <article className="card p-6 hover-lift transition-base">
          <h3 className="font-medium">Gentle prompts</h3>
          <p className="mt-1 text-sm muted">Supportive ideas matched to your mood to help you begin.</p>
        </article>
        <article className="card p-6 hover-lift transition-base">
          <h3 className="font-medium">Private by default</h3>
          <p className="mt-1 text-sm muted">Entries are stored locally with an optional passcode and encryption.</p>
        </article>
        <article className="card p-6 hover-lift transition-base">
          <h3 className="font-medium">See your progress</h3>
          <p className="mt-1 text-sm muted">Lightweight charts and streaks for motivation, not pressure.</p>
        </article>
      </section>
    </section>
  );
}
