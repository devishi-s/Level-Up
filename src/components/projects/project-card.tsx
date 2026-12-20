import { Button, Card } from "@/components/ui";
import { DIFFICULTY_LABEL } from "@/lib/projects/catalogue";
import type { Project } from "@/types/models";

export function ProjectCard({
  project,
  why,
  onOpen,
}: {
  project: Project;
  why: string;
  onOpen: (projectId: string) => void;
}) {
  return (
    <Card className="flex h-full flex-col gap-2">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
        {DIFFICULTY_LABEL[project.difficulty]} · {project.effortHours} h
      </p>
      <h3 className="text-xl font-extrabold">{project.name}</h3>
      <p className="text-sm">{project.whatToBuild}</p>
      <p className="text-sm">
        <span className="font-bold">Why this project? </span>
        {why}
      </p>
      <div className="mt-auto pt-2">
        <Button
          type="button"
          variant="secondary"
          className="px-4 py-2 text-sm"
          onClick={() => onOpen(project.id)}
        >
          See details
        </Button>
      </div>
    </Card>
  );
}
