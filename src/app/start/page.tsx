import { StartScreen } from "@/app/start/start-screen";
import { loadSkillGraph } from "@/lib/graph/loadGraph";

export default function StartPage() {
  const roles = loadSkillGraph().roles.map((role) => ({
    id: role.id,
    name: role.name,
  }));
  return <StartScreen roles={roles} />;
}
