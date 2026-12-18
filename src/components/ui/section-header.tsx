export function SectionHeader({
  kicker,
  title,
  body,
}: {
  kicker?: string;
  title: string;
  body?: string;
}) {
  return (
    <header className="rounded-2xl border border-ice bg-cream p-5">
      {kicker ? (
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-muted">
          {kicker}
        </p>
      ) : null}
      <h1 className="mt-2 text-3xl font-bold text-ink sm:text-4xl">{title}</h1>
      {body ? <p className="mt-3 max-w-3xl text-base text-ink">{body}</p> : null}
    </header>
  );
}
