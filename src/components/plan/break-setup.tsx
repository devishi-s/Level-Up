"use client";

import { useState } from "react";
import { Button, Card, Tabs } from "@/components/ui";
import {
  DEFAULT_WEEKS,
  MAX_WEEKS,
  MIN_WEEKS,
  daysBetween,
  parseIsoDate,
  type BreakPlanInput,
} from "@/lib/schedule/breakPlan";

const MODE_TABS = [
  { id: "weeks", label: "Number of weeks" },
  { id: "end", label: "End date" },
];

export function BreakSetup({
  value,
  onApply,
}: {
  value: BreakPlanInput;
  onApply: (input: BreakPlanInput) => string[] | null;
}) {
  const [startDate, setStartDate] = useState(value.startDate);
  const [mode, setMode] = useState(value.endDate ? "end" : "weeks");
  const [weeks, setWeeks] = useState(value.numberOfWeeks ?? DEFAULT_WEEKS);
  const [endDate, setEndDate] = useState(value.endDate ?? "");
  const [hours, setHours] = useState(value.hoursPerWeek);
  const [overrides, setOverrides] = useState<string[]>(
    (value.hoursByWeek ?? []).map((item) => (item === null ? "" : String(item))),
  );
  const [errors, setErrors] = useState<string[]>([]);

  const weekCount =
    mode === "end" && parseIsoDate(startDate) && parseIsoDate(endDate)
      ? Math.min(
          MAX_WEEKS,
          Math.max(MIN_WEEKS, Math.ceil((daysBetween(startDate, endDate) + 1) / 7)),
        )
      : weeks;

  function apply() {
    const hoursByWeek = Array.from({ length: weekCount }, (_, index) => {
      const raw = (overrides[index] ?? "").trim();
      return raw === "" ? null : Number(raw);
    });
    while (hoursByWeek.length > 0 && hoursByWeek[hoursByWeek.length - 1] === null) {
      hoursByWeek.pop();
    }
    const input: BreakPlanInput = {
      startDate,
      hoursPerWeek: hours,
      ...(mode === "end" ? { endDate } : { numberOfWeeks: weeks }),
      ...(hoursByWeek.length > 0 ? { hoursByWeek } : {}),
    };
    setErrors(onApply(input) ?? []);
  }

  return (
    <Card>
      <h3 className="text-xl font-extrabold">Break setup</h3>
      <div className="mt-4 grid gap-5">
        <div>
          <label className="block font-bold" htmlFor="setup-start">
            Start date
          </label>
          <input
            id="setup-start"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="lu-field mt-2 max-w-56"
          />
        </div>

        <div className="grid gap-3">
          <Tabs tabs={MODE_TABS} value={mode} onChange={setMode} />
          {mode === "weeks" ? (
            <div>
              <label className="block font-bold" htmlFor="setup-weeks">
                How many weeks? <span className="text-wine">{weeks}</span>
              </label>
              <input
                id="setup-weeks"
                type="range"
                min={MIN_WEEKS}
                max={MAX_WEEKS}
                value={weeks}
                onChange={(event) => setWeeks(Number(event.target.value))}
                className="mt-2 w-full accent-ink"
              />
            </div>
          ) : (
            <div>
              <label className="block font-bold" htmlFor="setup-end">
                End date
              </label>
              <input
                id="setup-end"
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="lu-field mt-2 max-w-56"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block font-bold" htmlFor="setup-hours">
            Hours per week
          </label>
          <input
            id="setup-hours"
            type="number"
            min={1}
            max={40}
            value={hours}
            onChange={(event) => setHours(Number(event.target.value))}
            className="lu-field mt-2 max-w-40"
          />
        </div>

        <fieldset>
          <legend className="font-bold">Lighter weeks (optional)</legend>
          <p className="mt-1 text-sm text-muted">
            Leave a week blank to use your usual hours.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Array.from({ length: weekCount }, (_, index) => (
              <label key={index} className="text-sm">
                <span className="block text-muted">Week {index + 1}</span>
                <input
                  type="number"
                  min={0}
                  max={hours}
                  placeholder={String(hours)}
                  value={overrides[index] ?? ""}
                  onChange={(event) => {
                    const next = [...overrides];
                    next[index] = event.target.value;
                    setOverrides(next);
                  }}
                  className="lu-field mt-1"
                />
              </label>
            ))}
          </div>
        </fieldset>

        {errors.length > 0 ? (
          <ul
            role="alert"
            className="grid gap-1 rounded-xl border border-wine bg-cream px-4 py-3 text-sm font-bold text-wine"
          >
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        ) : null}

        <div>
          <Button type="button" onClick={apply}>
            Update my plan
          </Button>
        </div>
      </div>
    </Card>
  );
}
