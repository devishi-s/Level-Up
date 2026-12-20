"use client";

import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { DEFAULT_WEEKS, addDays, type BreakPlanInput } from "@/lib/schedule/breakPlan";
import { formatShortDate } from "@/lib/schedule/pace";
import { studyPaceAdvice } from "@/lib/schedule/roadmap";

function endDateOf(value: BreakPlanInput): string {
  return value.endDate ?? addDays(value.startDate, (value.numberOfWeeks ?? DEFAULT_WEEKS) * 7 - 1);
}

export function StudyPace({
  value,
  onApply,
}: {
  value: BreakPlanInput;
  onApply: (input: BreakPlanInput) => string[] | null;
}) {
  const [hours, setHours] = useState(value.hoursPerWeek);
  const [endDate, setEndDate] = useState(endDateOf(value));
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState<string | null>(null);

  function apply() {
    const problems = onApply({ startDate: value.startDate, endDate, hoursPerWeek: hours });
    setErrors(problems ?? []);
    setSaved(
      problems
        ? null
        : `Saved. ${studyPaceAdvice(hours)} Your break ends on ${formatShortDate(endDate)}.`,
    );
  }

  return (
    <Card>
      <h3 className="text-xl font-extrabold">Study pace</h3>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <label className="block font-bold" htmlFor="pace-hours">
            Hours per week
          </label>
          <input
            id="pace-hours"
            type="number"
            min={1}
            max={40}
            value={hours}
            onChange={(event) => {
              setHours(Number(event.target.value));
              setSaved(null);
            }}
            className="lu-field mt-2 max-w-40"
          />
        </div>
        <div>
          <label className="block font-bold" htmlFor="pace-end">
            Break ends on
          </label>
          <input
            id="pace-end"
            type="date"
            value={endDate}
            onChange={(event) => {
              setEndDate(event.target.value);
              setSaved(null);
            }}
            className="lu-field mt-2 max-w-56"
          />
        </div>
      </div>

      {errors.length > 0 ? (
        <ul
          role="alert"
          className="mt-4 grid gap-1 rounded-xl border border-wine bg-cream px-4 py-3 text-sm font-bold text-wine"
        >
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
      {saved ? (
        <p role="status" className="mt-4 rounded-xl border border-ice bg-mist px-4 py-3 text-sm font-bold">
          {saved}
        </p>
      ) : null}

      <Button type="button" className="mt-4" onClick={apply}>
        Save pace
      </Button>
    </Card>
  );
}
