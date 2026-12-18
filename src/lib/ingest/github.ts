import { ruleBasedExtractor } from "@/lib/extract/ruleBasedExtractor";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import {
  readGithubCache,
  writeGithubCache,
} from "@/lib/ingest/githubCache";
import { linkedInBlockedMessage } from "@/lib/ingest/linkedinGuard";
import type { ExtractedProfile, ExtractedSkill, SkillEvidence } from "@/types/models";

const LANGUAGE_TO_SKILL: Record<string, string> = {
  python: "python-basics",
  "jupyter notebook": "jupyter",
  javascript: "javascript",
  typescript: "typescript",
  html: "html",
  css: "css",
};

interface GithubRepo {
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  fork: boolean;
}

export interface GithubIngestOptions {
  fetchImpl?: typeof fetch;
}

export async function ingestGithubProfile(
  usernameOrUrl: string,
  options: GithubIngestOptions = {},
): Promise<ExtractedProfile> {
  const blocked = linkedInBlockedMessage(usernameOrUrl);
  if (blocked) {
    return fail(usernameOrUrl, blocked);
  }

  const username = parseGithubUsername(usernameOrUrl);
  if (!username) {
    return fail(usernameOrUrl, "Enter a public GitHub username or profile URL.");
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const warnings: string[] = [];
  const skills = new Map<string, ExtractedSkill>();

  const reposResult = await githubGet<GithubRepo[]>(
    `https://api.github.com/users/${username}/repos?per_page=8&sort=updated`,
    fetchImpl,
  );

  if (reposResult.error) {
    return fail(username, reposResult.error);
  }

  const repos = (reposResult.data ?? []).filter((repo) => !repo.fork).slice(0, 5);

  for (const repo of repos) {
    if (repo.language) {
      addLanguageEvidence(skills, repo);
    }

    const readme = await githubGet<{ content?: string; encoding?: string }>(
      `https://api.github.com/repos/${username}/${repo.name}/readme`,
      fetchImpl,
    );

    if (readme.error) {
      if (readme.rateLimited) {
        warnings.push(readme.error);
        break;
      }
      continue;
    }

    const readmeText = decodeReadme(readme.data);
    if (!readmeText) {
      continue;
    }

    const extracted = ruleBasedExtractor.extractFromText({
      text: `${repo.name}\n${repo.description ?? ""}\n${readmeText}`,
      sourceType: "github",
      sourceReference: repo.html_url,
    });

    for (const skill of extracted.skills) {
      mergeSkill(skills, {
        ...skill,
        applicationSignal: "demonstrated",
        evidence: skill.evidence.map((item) => ({
          ...item,
          evidenceType: "repository",
          applicationSignal: "demonstrated",
          confidence: Math.max(item.confidence, 0.8),
        })),
      });
    }
  }

  if (skills.size === 0 && warnings.length === 0) {
    warnings.push("No public repository evidence was found for this GitHub profile.");
  }

  return {
    sourceType: "github",
    sourceReference: `https://github.com/${username}`,
    skills: [...skills.values()].sort((a, b) => a.name.localeCompare(b.name)),
    warnings,
  };
}

export function parseGithubUsername(value: string): string | null {
  const trimmed = value.trim();
  const fromUrl = trimmed.match(/github\.com\/([A-Za-z0-9-]+)/i);
  const username = fromUrl?.[1] ?? trimmed.replace(/^@/, "");
  return /^[A-Za-z0-9-]+$/.test(username) ? username : null;
}

async function githubGet<T>(
  url: string,
  fetchImpl: typeof fetch,
): Promise<{ data?: T; error?: string; rateLimited?: boolean }> {
  const cached = readGithubCache<T>(url);
  if (cached) {
    return { data: cached };
  }

  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "level-up-hackathon",
      },
    });
  } catch {
    return { error: "GitHub could not be reached. Try pasted text instead." };
  }

  if (response.status === 403 || response.status === 429) {
    const stale = readGithubCache<T>(url);
    if (stale) {
      return { data: stale };
    }
    return {
      error:
        "GitHub public API rate limit reached. Wait and retry, or paste profile text instead.",
      rateLimited: true,
    };
  }

  if (response.status === 404) {
    return { error: "That GitHub profile or README was not found." };
  }

  if (!response.ok) {
    return { error: `GitHub request failed (${response.status}).` };
  }

  const data = (await response.json()) as T;
  writeGithubCache(url, data);
  return { data };
}

function decodeReadme(data?: { content?: string; encoding?: string }): string {
  if (!data?.content) {
    return "";
  }
  if (data.encoding === "base64") {
    return Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
  }
  return data.content;
}

function addLanguageEvidence(
  skills: Map<string, ExtractedSkill>,
  repo: GithubRepo,
): void {
  const skillId = LANGUAGE_TO_SKILL[repo.language!.toLowerCase()];
  if (!skillId) {
    return;
  }

  const evidence: SkillEvidence = {
    skillId,
    evidenceType: "repository",
    applicationSignal: "demonstrated",
    sourceReference: repo.html_url,
    excerpt: `${repo.name} uses ${repo.language} as a primary language.`,
    confidence: 0.76,
  };

  const skillName =
    loadSkillGraph().skills.find((skill) => skill.id === skillId)?.name ?? skillId;

  mergeSkill(skills, {
    skillId,
    name: skillName,
    applicationSignal: "demonstrated",
    evidence: [evidence],
  });
}

function mergeSkill(
  skills: Map<string, ExtractedSkill>,
  incoming: ExtractedSkill,
): void {
  const existing = skills.get(incoming.skillId);
  if (!existing) {
    skills.set(incoming.skillId, incoming);
    return;
  }
  existing.evidence.push(...incoming.evidence);
  existing.applicationSignal = "demonstrated";
}

function fail(sourceReference: string, warning: string): ExtractedProfile {
  return {
    sourceType: "github",
    sourceReference,
    skills: [],
    warnings: [warning],
  };
}
