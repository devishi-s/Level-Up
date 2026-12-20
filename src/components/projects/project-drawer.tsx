"use client";

import { WhyBlock } from "@/components/progress/why-block";
import { Button, Card, Drawer } from "@/components/ui";
import type { Explanation } from "@/lib/progress/explain";
import { DIFFICULTY_LABEL } from "@/lib/projects/catalogue";
import type { Project } from "@/types/models";

export function ProjectDrawer({
  project,
  explanation,
  nameOf,
  completed,
  onComplete,
  onClose,
}: {
  project: Project;
  explanation: Explanation;
  nameOf: (skillId: string) => string;
  completed: boolean;
  onComplete: () => void;
  onClose: () => void;
}) {
  return (
    <Drawer label={`${project.name} details`} onClose={onClose}>
      <Card>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
          {DIFFICULTY_LABEL[project.difficulty]} · {project.effortHours} h
        </p>
        <h2 className="mt-1 text-2xl font-bold">{project.name}</h2>
        <p className="mt-2 text-sm">{project.whatToBuild}</p>

        {project.teachesSkillIds.length > 0 ? (
          <>
            <h3 className="mt-4 font-bold">Skills it teaches</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {project.teachesSkillIds.map((skillId) => (
                <li
                  key={skillId}
                  className="rounded-full border border-ice bg-mist px-3 py-1 text-sm font-bold"
                >
                  {nameOf(skillId)}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <h3 className="mt-4 font-bold">Done when</h3>
        <ul className="mt-1 list-disc pl-5 text-sm">
          {project.completionCriteria.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Card>

      <WhyBlock explanation={explanation} />

      <Card>
        <h3 className="text-lg font-bold">I completed this project</h3>
        {completed ? (
          <p className="mt-2 text-sm font-bold">Completed.</p>
        ) : (
          <Button
            type="button"
            className="mt-3 px-4 py-2 text-sm"
            onClick={onComplete}
          >
            Mark project complete
          </Button>
        )}
      </Card>
    </Drawer>
  );
}
