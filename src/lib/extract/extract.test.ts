import { beforeEach, describe, expect, it, vi } from "vitest";
import { ruleBasedExtractor } from "@/lib/extract/ruleBasedExtractor";
import {
  studentSampleText,
  targetAiEngineerSampleText,
} from "@/fixtures/sampleProfiles";
import { ingestGithubProfile } from "@/lib/ingest/github";
import { clearGithubCache } from "@/lib/ingest/githubCache";
import { ingestManualSkills } from "@/lib/ingest/manual";
import { ingestPastedText } from "@/lib/ingest/paste";
import { ingestPdfBytes } from "@/lib/ingest/pdf";
import { makeSimplePdf } from "@/lib/ingest/makeSimplePdf";

function skillMap(result: { skills: { skillId: string; applicationSignal: string; evidence: unknown[] }[] }) {
  return new Map(result.skills.map((skill) => [skill.skillId, skill]));
}

describe("sample profile extraction", () => {
  it("turns the student sample into structured skills with evidence", () => {
    const result = ingestPastedText(studentSampleText, {
      sourceReference: "fixture:student",
    });
    const skills = skillMap(result);

    expect(result.skills.length).toBeGreaterThan(3);
    expect(skills.get("python-basics")?.applicationSignal).toBe("demonstrated");
    expect(skills.get("javascript")?.applicationSignal).toBe("claimed");
    expect(skills.get("pandas")?.applicationSignal).toBe("in_progress");
    expect(skills.get("python-basics")?.evidence[0]?.excerpt).toBeTruthy();
    expect(skills.get("python-basics")?.evidence[0]?.sourceReference).toBe(
      "fixture:student",
    );
  });

  it("turns the AI-engineer target sample into structured skills with evidence", () => {
    const result = ingestPastedText(targetAiEngineerSampleText, {
      sourceReference: "fixture:target-ai-engineer",
    });
    const skills = skillMap(result);

    expect(skills.get("pandas")?.applicationSignal).toBe("demonstrated");
    expect(skills.get("scikit-learn")?.applicationSignal).toBe("demonstrated");
    expect(skills.get("model-evaluation")?.applicationSignal).toBe("demonstrated");
    expect(skills.get("pytorch")?.applicationSignal).toBe("demonstrated");
    expect(skills.get("sql-basics")?.evidence.length).toBeGreaterThan(0);
  });
});

describe("normalisation and input types", () => {
  it("maps aliases such as JS and sklearn", () => {
    const result = ruleBasedExtractor.extractFromText({
      text: "Skills: JS, sklearn",
      sourceType: "pasted_text",
      sourceReference: "alias-test",
    });
    const ids = result.skills.map((skill) => skill.skillId);
    expect(ids).toContain("javascript");
    expect(ids).toContain("scikit-learn");
  });

  it("accepts manual skill entry", () => {
    const result = ingestManualSkills([
      { skill: "JS", applicationSignal: "claimed" },
      {
        skill: "Python",
        applicationSignal: "demonstrated",
        note: "Used in a college project",
      },
    ]);
    const skills = skillMap(result);
    expect(skills.get("javascript")?.applicationSignal).toBe("claimed");
    expect(skills.get("python-basics")?.evidence[0]?.excerpt).toContain(
      "college project",
    );
  });

  it("parses a PDF in memory", async () => {
    const pdf = makeSimplePdf("Projects: Built a Pandas analysis notebook.");
    const result = await ingestPdfBytes(pdf, "sample.pdf");
    expect(result.sourceType).toBe("resume_pdf");
    expect(result.skills.some((skill) => skill.skillId === "pandas")).toBe(true);
  });

  it("does not scrape LinkedIn", () => {
    const result = ingestPastedText("https://www.linkedin.com/in/example");
    expect(result.skills).toEqual([]);
    expect(result.warnings[0]).toMatch(/paste the profile text/i);
  });
});

describe("GitHub ingest", () => {
  beforeEach(() => {
    clearGithubCache();
  });

  it("extracts repository evidence and caches responses", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (String(url).includes("/users/octo-student/repos")) {
        return jsonResponse([
          {
            name: "attendance-dashboard",
            description: "College project",
            html_url: "https://github.com/octo-student/attendance-dashboard",
            language: "Python",
            fork: false,
          },
        ]);
      }
      if (String(url).includes("/readme")) {
        return jsonResponse({
          encoding: "base64",
          content: Buffer.from(
            "Built a Python script to clean CSV files.",
          ).toString("base64"),
        });
      }
      return jsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const first = await ingestGithubProfile("octo-student", { fetchImpl });
    const second = await ingestGithubProfile("octo-student", { fetchImpl });

    expect(first.skills.some((skill) => skill.skillId === "python-basics")).toBe(
      true,
    );
    expect(second.skills.length).toBe(first.skills.length);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("handles GitHub rate limits without throwing", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ message: "rate limit" }, 403));
    const result = await ingestGithubProfile("octo-student", {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(result.skills).toEqual([]);
    expect(result.warnings[0]).toMatch(/rate limit/i);
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
