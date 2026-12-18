"use client";

import { useState } from "react";
import { Badge, Button, Card } from "@/components/ui";
import type { ExtractedProfile, SkillStatus } from "@/types/models";

export function IngestForm() {
  const [text, setText] = useState("");
  const [github, setGithub] = useState("");
  const [manual, setManual] = useState("Python, claimed");
  const [result, setResult] = useState<ExtractedProfile | null>(null);
  const [error, setError] = useState("");

  async function run(request: Promise<Response>) {
    setError("");
    const response = await request;
    const data = (await response.json()) as ExtractedProfile & { error?: string };
    if (!response.ok) {
      setError(data.error ?? "Could not extract skills.");
      return;
    }
    setResult(data);
  }

  return (
    <Card>
      <h2 className="text-2xl font-bold">Try an input</h2>
      <p className="mt-2 text-sm text-muted">
        Paste text, upload a PDF, enter skills, or use a public GitHub username.
        LinkedIn links are not fetched.
      </p>

      <label className="mt-4 block text-sm font-bold" htmlFor="paste">
        Pasted profile text
      </label>
      <textarea
        id="paste"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="lu-field mt-2 min-h-28 text-sm"
      />
      <Button
        type="button"
        className="mt-3"
        onClick={() =>
          run(
            fetch("/api/extract/paste", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text }),
            }),
          )
        }
      >
        Extract from paste
      </Button>

      <label className="mt-5 block text-sm font-bold" htmlFor="pdf">
        Resume PDF
      </label>
      <input
        id="pdf"
        type="file"
        accept="application/pdf"
        className="mt-2 block w-full text-sm text-ink file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:font-bold file:text-cream"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const form = new FormData();
          form.set("file", file);
          void run(fetch("/api/extract/pdf", { method: "POST", body: form }));
        }}
      />

      <label className="mt-5 block text-sm font-bold" htmlFor="manual">
        Manual skills (`name, claimed|demonstrated|in_progress`)
      </label>
      <input
        id="manual"
        value={manual}
        onChange={(event) => setManual(event.target.value)}
        className="lu-field mt-2 text-sm"
      />
      <Button
        type="button"
        variant="secondary"
        className="mt-3"
        onClick={() => {
          const [skill, signal] = manual.split(",").map((part) => part.trim());
          return run(
            fetch("/api/extract/manual", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                skills: [
                  {
                    skill,
                    applicationSignal: signal || "claimed",
                  },
                ],
              }),
            }),
          );
        }}
      >
        Extract manual skill
      </Button>

      <label className="mt-5 block text-sm font-bold" htmlFor="github">
        Public GitHub username
      </label>
      <input
        id="github"
        value={github}
        onChange={(event) => setGithub(event.target.value)}
        className="lu-field mt-2 text-sm"
      />
      <Button
        type="button"
        variant="ghost"
        className="mt-3"
        onClick={() =>
          run(fetch(`/api/extract/github?username=${encodeURIComponent(github)}`))
        }
      >
        Extract from GitHub
      </Button>

      {error ? <p className="mt-4 text-sm text-alert">{error}</p> : null}
      {result ? <ResultList profile={result} /> : null}
    </Card>
  );
}

function ResultList({ profile }: { profile: ExtractedProfile }) {
  return (
    <div className="mt-5">
      {profile.warnings.map((warning) => (
        <p key={warning} className="text-sm text-alert">
          {warning}
        </p>
      ))}
      <ul className="mt-3 grid gap-2">
        {profile.skills.map((skill) => (
          <li key={skill.skillId} className="rounded-xl border border-ice bg-mist px-3 py-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <strong>{skill.name}</strong>
              <Badge status={skill.applicationSignal as SkillStatus} />
            </div>
            <div className="mt-1 text-muted">
              {(
                skill.evidence.find(
                  (item) => item.applicationSignal === skill.applicationSignal,
                ) ?? skill.evidence[0]
              )?.excerpt}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
