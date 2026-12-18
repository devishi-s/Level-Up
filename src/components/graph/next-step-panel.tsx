import { Card } from "@/components/ui";
import type { RankedAction } from "@/lib/scoring/scoreActions";
import { SCORE_FACTORS } from "@/lib/scoring/weights";

export function NextStepPanel({
  next,
  ranked,
}: {
  next: RankedAction | undefined;
  ranked: RankedAction[];
}) {
  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-2">
      <Card tone="wine">
        <h2 className="text-2xl font-bold">Next best step</h2>
        {next ? (
          <>
            <p className="mt-2 text-xl font-bold">{next.name}</p>
            <p className="mt-2 text-sm">{next.explanation}</p>
            <FactorList action={next} />
          </>
        ) : (
          <p className="mt-2 text-sm">No next action is available.</p>
        )}
      </Card>
      <Card>
        <h2 className="text-2xl font-bold">Next actions</h2>
        <ol className="mt-3 grid gap-3">
          {ranked.map((action, index) => (
            <li key={action.skillId} className="rounded-xl border border-ice bg-mist p-3">
              <p className="font-bold">
                {index + 1}. {action.name}
              </p>
              <p className="mt-1 text-sm text-muted">
                {action.state.replace("_", " ")} · score {action.score.toFixed(4)}
              </p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

function FactorList({ action }: { action: RankedAction }) {
  return (
    <ul className="mt-3 grid gap-1 text-sm text-muted">
      {SCORE_FACTORS.map((factor) => (
        <li key={factor}>
          {factor === "evidenceValue" ? "evidence value" : factor}:{" "}
          {action.factors[factor].toFixed(2)} × {action.weights[factor].toFixed(2)}
        </li>
      ))}
    </ul>
  );
}
