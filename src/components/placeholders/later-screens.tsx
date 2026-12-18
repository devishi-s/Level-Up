"use client";

import { useState } from "react";
import { Badge, Button, Card, ProgressBar } from "@/components/ui";

export function LaterScreenPlaceholders() {
  const [celebrated, setCelebrated] = useState(false);

  return (
    <div className="grid gap-6">
      <Card>
        <h2 className="text-2xl font-bold">Week Levels</h2>
        <p className="mt-2 text-muted">Placeholder levels for the winter break plan.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {["Level 1 · First snow", "Level 2 · Warm lights", "Level 3 · Practice rink", "Level 4 · Finale glow"].map(
            (label, index) => (
              <div
                key={label}
                className="rounded-xl border border-ice bg-mist p-4"
              >
                <p className="font-display text-xl text-ink">{label}</p>
                <p className="mt-1 text-sm text-muted">About {6 + index} hours of focused work</p>
              </div>
            ),
          )}
        </div>
      </Card>

      <Card>
        <h2 className="text-2xl font-bold">Next best step</h2>
        <p className="mt-2 text-ink">
          Pandas is a friendly next move because Python basics already show up in your college project.
        </p>
        <div className="mt-4">
          <ProgressBar completed={celebrated ? 3 : 2} total={6} />
        </div>
        <Button
          className="mt-4"
          type="button"
          onClick={() => setCelebrated(true)}
        >
          Mark this milestone demonstrated
        </Button>
      </Card>

      <Card>
        <h2 className="text-2xl font-bold">Graph nodes by status</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Badge status="demonstrated" />
          <Badge status="claimed" />
          <Badge status="in_progress" />
          <Badge status="not_found" />
          <Badge status="needs_validation" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Node label="Python basics" statusClass="border-ink bg-ink text-cream" />
          <Node label="Git and GitHub" statusClass="border-taupe bg-taupe text-ink" />
          <Node label="Pandas" statusClass="border-ice bg-ice text-ink" />
          <Node label="Deep learning" statusClass="border-dashed border-muted bg-transparent text-ink" />
          <Node label="SQL basics" statusClass="border-alert bg-cream text-alert" />
        </div>
      </Card>
    </div>
  );
}

function Node({ label, statusClass }: { label: string; statusClass: string }) {
  return (
    <div className={`rounded-xl border px-4 py-3 text-center font-bold ${statusClass}`}>
      {label}
    </div>
  );
}
