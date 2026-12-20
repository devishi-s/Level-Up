import { describe, expect, it } from "vitest";
import { mergeEvidence, parseBedrockSkills } from "@/lib/extract/bedrockExtractor";
import { ruleBasedExtractor } from "@/lib/extract/ruleBasedExtractor";
import { loadSkillGraph } from "@/lib/graph/loadGraph";

const skills = loadSkillGraph().skills;
const SOURCE = [
  "Built a churn prediction model with scikit-learn for my final-year project.",
  "Currently learning AWS Lambda on weekends.",
].join("\n");

function reply(items: unknown[]): string {
  return `Here you go:\n${JSON.stringify({ skills: items })}`;
}

describe("Bedrock suggestions", () => {
  it("keeps suggestions that name a known skill and quote the source", () => {
    const evidence = parseBedrockSkills(
      reply([
        {
          skillId: "scikit-learn",
          signal: "demonstrated",
          excerpt: "Built a churn prediction model with scikit-learn",
        },
        { skillId: "aws-lambda", signal: "in_progress", excerpt: "currently  learning aws lambda" },
      ]),
      SOURCE,
      "pasted-text",
      skills,
    );
    expect(evidence.map((item) => [item.skillId, item.applicationSignal, item.evidenceType])).toEqual([
      ["scikit-learn", "demonstrated", "project"],
      ["aws-lambda", "in_progress", "course"],
    ]);
    expect(evidence.every((item) => item.sourceReference === "pasted-text")).toBe(true);
  });

  it("drops invented evidence, unknown skills, bad signals and unreadable replies", () => {
    const evidence = parseBedrockSkills(
      reply([
        { skillId: "pytorch", signal: "demonstrated", excerpt: "Trained a CNN in PyTorch" },
        { skillId: "quantum-computing", signal: "claimed", excerpt: "Currently learning AWS Lambda" },
        { skillId: "aws-lambda", signal: "expert", excerpt: "Currently learning AWS Lambda" },
        { skillId: "aws-lambda", signal: "claimed", excerpt: "" },
      ]),
      SOURCE,
      "pasted-text",
      skills,
    );
    expect(evidence).toEqual([]);
    expect(parseBedrockSkills("Sorry, I can't help.", SOURCE, "pasted-text", skills)).toEqual([]);
    expect(parseBedrockSkills("{not json}", SOURCE, "pasted-text", skills)).toEqual([]);
  });

  it("adds new skills and stronger signals without losing rule-based evidence", () => {
    const base = ruleBasedExtractor.extractFromText({
      text: "Skills: Python, Git",
      sourceType: "pasted_text",
      sourceReference: "pasted-text",
    });
    const before = base.skills.find((skill) => skill.skillId === "python-basics");
    expect(before?.applicationSignal).toBe("claimed");

    const merged = mergeEvidence(
      base,
      [
        {
          skillId: "python-basics",
          evidenceType: "project",
          applicationSignal: "demonstrated",
          sourceReference: "pasted-text",
          excerpt: "Built a Python scraper",
          confidence: 0.8,
        },
        {
          skillId: "aws-lambda",
          evidenceType: "course",
          applicationSignal: "in_progress",
          sourceReference: "pasted-text",
          excerpt: "Learning AWS Lambda",
          confidence: 0.5,
        },
      ],
      skills,
    );
    const python = merged.skills.find((skill) => skill.skillId === "python-basics");
    expect(python?.applicationSignal).toBe("demonstrated");
    expect(python?.evidence.length).toBe((before?.evidence.length ?? 0) + 1);
    expect(merged.skills.find((skill) => skill.skillId === "aws-lambda")?.name).toBe(
      skills.find((skill) => skill.id === "aws-lambda")?.name,
    );
    expect(mergeEvidence(base, [], skills)).toBe(base);
  });
});
