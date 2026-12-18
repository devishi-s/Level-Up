"use client";

import { useState } from "react";
import type { ExtractedProfile } from "@/types/models";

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
    <section className="rounded-3xl border border-[#c9d9e6] bg-white p-6">
      <h2 className="text-xl font-semibold">Try an input</h2>
      <p className="mt-2 text-sm text-[#3d5a6e]">
        Paste text, upload a PDF, enter skills, or use a public GitHub username.
        LinkedIn links are not fetched.
      </p>

      <label className="mt-4 block text-sm font-medium" htmlFor="paste">
        Pasted profile text
      </label>
      <textarea
        id="paste"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="mt-2 min-h-28 w-full rounded-2xl border border-[#c9d9e6] p-3 text-sm"
      />
      <button
        type="button"
        className="mt-2 rounded-full bg-[#1d3344] px-4 py-2 text-sm text-white"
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
      </button>

      <label className="mt-5 block text-sm font-medium" htmlFor="pdf">
        Resume PDF
      </label>
      <input
        id="pdf"
        type="file"
        accept="application/pdf"
        className="mt-2 block text-sm"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const form = new FormData();
          form.set("file", file);
          void run(fetch("/api/extract/pdf", { method: "POST", body: form }));
        }}
      />

      <label className="mt-5 block text-sm font-medium" htmlFor="manual">
        Manual skills (`name, claimed|demonstrated|in_progress`)
      </label>
      <input
        id="manual"
        value={manual}
        onChange={(event) => setManual(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-[#c9d9e6] p-3 text-sm"
      />
      <button
        type="button"
        className="mt-2 rounded-full border border-[#1d3344] px-4 py-2 text-sm"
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
      </button>

      <label className="mt-5 block text-sm font-medium" htmlFor="github">
        Public GitHub username
      </label>
      <input
        id="github"
        value={github}
        onChange={(event) => setGithub(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-[#c9d9e6] p-3 text-sm"
      />
      <button
        type="button"
        className="mt-2 rounded-full border border-[#1d3344] px-4 py-2 text-sm"
        onClick={() =>
          run(fetch(`/api/extract/github?username=${encodeURIComponent(github)}`))
        }
      >
        Extract from GitHub
      </button>

      {error ? <p className="mt-4 text-sm text-[#9a3b2f]">{error}</p> : null}
      {result ? <ResultList profile={result} /> : null}
    </section>
  );
}

function ResultList({ profile }: { profile: ExtractedProfile }) {
  return (
    <div className="mt-5">
      {profile.warnings.map((warning) => (
        <p key={warning} className="text-sm text-[#9a3b2f]">
          {warning}
        </p>
      ))}
      <ul className="mt-3 grid gap-2">
        {profile.skills.map((skill) => (
          <li key={skill.skillId} className="rounded-xl bg-[#f4f8fb] px-3 py-2 text-sm">
            <strong>{skill.name}</strong> · {skill.applicationSignal.replace("_", " ")}
            <div className="text-[#3d5a6e]">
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
