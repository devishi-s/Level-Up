import type { Skill } from "@/types/models";

export function normalizeAlias(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9+.#]+/g, " ").trim();
}

export function buildAliasIndex(skills: Skill[]): Map<string, string> {
  const index = new Map<string, string>();

  for (const skill of skills) {
    index.set(normalizeAlias(skill.id), skill.id);
    index.set(normalizeAlias(skill.name), skill.id);
    for (const alias of skill.aliases) {
      index.set(normalizeAlias(alias), skill.id);
    }
  }

  return index;
}

export function resolveSkillId(
  raw: string,
  aliasIndex: Map<string, string>,
): string | undefined {
  return aliasIndex.get(normalizeAlias(raw));
}
