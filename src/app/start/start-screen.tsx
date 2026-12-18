"use client";

import { useState } from "react";
import { ButtonLink, Card, SectionHeader, Tabs } from "@/components/ui";

export function StartScreen() {
  const [youTab, setYouTab] = useState("paste");
  const [targetTab, setTargetTab] = useState("paste");
  const [weeks, setWeeks] = useState(4);
  const [hours, setHours] = useState(8);

  return (
    <main className="flex w-full flex-col gap-5">
      <SectionHeader
        kicker="Set up your run"
        title="Two profiles. One winter break."
        body="Tell us about you, pick an inspiration, then set the weeks and hours you actually have."
      />

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <Card className="flex h-full flex-col">
          <h2 className="text-3xl font-bold text-ink">You</h2>
          <p className="mt-2 min-h-12 text-muted">Paste, upload, or type what you already have.</p>
          <div className="mt-4">
            <Tabs
              tabs={[
                { id: "paste", label: "Paste" },
                { id: "pdf", label: "PDF" },
                { id: "github", label: "GitHub" },
              ]}
              value={youTab}
              onChange={setYouTab}
            />
          </div>
          <InputSlot tab={youTab} who="your" />
        </Card>

        <Card className="flex h-full flex-col">
          <h2 className="text-3xl font-bold text-ink">Your inspiration</h2>
          <p className="mt-2 min-h-12 text-muted">
            Public GitHub, a portfolio, or pasted text. LinkedIn stays paste-only.
          </p>
          <div className="mt-4">
            <Tabs
              tabs={[
                { id: "paste", label: "Paste" },
                { id: "pdf", label: "PDF" },
                { id: "github", label: "GitHub" },
              ]}
              value={targetTab}
              onChange={setTargetTab}
            />
          </div>
          <InputSlot tab={targetTab} who="their" />
        </Card>
      </div>

      <Card>
        <h2 className="text-3xl font-bold text-ink">Break setup</h2>
        <label className="mt-4 block font-bold" htmlFor="weeks">
          Weeks: {weeks}
        </label>
        <input
          id="weeks"
          type="range"
          min={1}
          max={8}
          value={weeks}
          onChange={(event) => setWeeks(Number(event.target.value))}
          className="mt-2 w-full accent-ink"
        />
        <label className="mt-5 block font-bold" htmlFor="hours">
          Hours per week
        </label>
        <input
          id="hours"
          type="number"
          min={1}
          max={40}
          value={hours}
          onChange={(event) => setHours(Number(event.target.value))}
          className="lu-field mt-2 max-w-xs"
        />
        <p className="mt-3 text-sm text-muted">
          Total capacity: {weeks * hours} hours across {weeks} Levels.
        </p>
        <div className="mt-5">
          <ButtonLink href="/review">See sample extraction</ButtonLink>
        </div>
      </Card>
    </main>
  );
}

function InputSlot({ tab, who }: { tab: string; who: string }) {
  if (tab === "pdf") {
    return (
      <input
        type="file"
        accept="application/pdf"
        aria-label={`Upload ${who} PDF`}
        className="mt-4 block w-full flex-1 text-sm text-ink"
      />
    );
  }

  if (tab === "github") {
    return (
      <input
        type="text"
        placeholder="Public GitHub username"
        aria-label={`${who} GitHub username`}
        className="lu-field mt-4 flex-1"
      />
    );
  }

  return (
    <textarea
      placeholder={`Paste ${who} profile text`}
      aria-label={`Paste ${who} profile text`}
      className="lu-field mt-4 min-h-32 flex-1"
    />
  );
}
