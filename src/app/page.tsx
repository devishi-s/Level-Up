import { ButtonLink } from "@/components/ui";

export default function Home() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center">
      <section className="lu-card-wine flex w-full flex-col items-center gap-8 rounded-3xl border border-wine bg-wine px-6 py-14 text-center text-cream shadow-glow sm:px-12 sm:py-16">
        <p className="rounded-full border border-cream/30 bg-cream/10 px-4 py-1 text-xs font-extrabold uppercase tracking-[0.2em] text-cream">
          Winter Break Navigator
        </p>
        <div className="flex flex-col items-center gap-4">
          <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.03] tracking-tight text-cream sm:text-7xl">
            Level up your winter break.
          </h1>
          <p className="max-w-md text-base text-cream/90 sm:text-lg">
            Tell us where you are. We&apos;ll show you a plan that fits your
            break and ends with something you can actually finish.
          </p>
        </div>
        <ButtonLink
          href="/start"
          variant="primary"
          className="border-ink bg-ink px-9 py-3.5 text-lg font-extrabold text-cream hover:bg-ink/90"
        >
          Start climbing
        </ButtonLink>
      </section>
    </main>
  );
}
