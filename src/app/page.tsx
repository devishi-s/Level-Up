import { ButtonLink, Card, SectionHeader } from "@/components/ui";

export default function Home() {
  return (
    <main className="flex w-full flex-col gap-6">
      <SectionHeader
        kicker="Winter Hacks"
        title="Inspired by someone's journey? Level up your winter break."
        body="Choose a profile that inspires you. We'll show you where you stand today and turn your break into a plan you can actually finish."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <ButtonLink href="/start" className="text-lg">
          Start my winter map
        </ButtonLink>
        <ButtonLink href="/review" variant="secondary">
          Peek at sample skills
        </ButtonLink>
        <ButtonLink href="/compare" variant="ghost">
          See the sample comparison
        </ButtonLink>
        <ButtonLink href="/graph" variant="secondary">
          See the skill graph
        </ButtonLink>
      </div>

      <div className="grid items-stretch gap-4 md:grid-cols-3">
        <Card tone="wine" className="h-full">
          <h2 className="text-2xl font-bold">You first</h2>
          <p className="mt-2">
            Your starting point is not a disadvantage. It's where the roadmap begins.
          </p>
        </Card>
        <Card tone="wine" className="h-full">
          <h2 className="text-2xl font-bold">A direction</h2>
          <p className="mt-2">
            A profile shows what someone achieved. We help you find a next step.
          </p>
        </Card>
        <Card tone="wine" className="h-full">
          <h2 className="text-2xl font-bold">One level a week</h2>
          <p className="mt-2">
            The plan fits your break hours. Leftovers wait calmly in After the break.
          </p>
        </Card>
      </div>
    </main>
  );
}
