"use client";

import { useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { stateClass } from "@/components/graph/graph-legend";
import { GRAPH_NODE_SIZE, layoutLeftToRight } from "@/lib/graph/layout";
import type { SkillReadiness } from "@/lib/graph/readiness";
import type { Dependency } from "@/types/models";

type SkillNodeData = {
  label: string;
  state: SkillReadiness["state"];
};

function SkillNode({ data }: NodeProps<Node<SkillNodeData>>) {
  return (
    <div
      className={`flex h-16 w-[180px] items-center justify-center rounded-xl border px-2 text-center text-sm font-bold ${stateClass(data.state)}`}
    >
      <Handle type="target" position={Position.Left} className="!opacity-0" />
      {data.label}
      <Handle type="source" position={Position.Right} className="!opacity-0" />
    </div>
  );
}

const nodeTypes = { skill: SkillNode };

export function SkillGraph({
  readiness,
  dependencies,
  selectedId,
  onSelect,
  className = "h-[640px]",
}: {
  readiness: SkillReadiness[];
  dependencies: Dependency[];
  selectedId: string | null;
  onSelect: (skillId: string) => void;
  className?: string;
}) {
  const { nodes, edges } = useMemo(() => {
    const layoutNodes = readiness.map((skill) => ({
      id: skill.skillId,
      width: GRAPH_NODE_SIZE.width,
      height: GRAPH_NODE_SIZE.height,
    }));
    const layoutEdges = dependencies.map((edge) => ({
      source: edge.prerequisiteSkillId,
      target: edge.dependentSkillId,
    }));
    const placed = layoutLeftToRight(layoutNodes, layoutEdges);

    return {
      nodes: placed.map((node) => {
        const skill = readiness.find((item) => item.skillId === node.id);
        return {
          id: node.id,
          type: "skill",
          position: { x: node.x, y: node.y },
          data: {
            label: skill?.name ?? node.id,
            state: skill?.state ?? "ready",
          },
          selected: node.id === selectedId,
        };
      }),
      edges: dependencies.map((edge) => ({
        id: `${edge.prerequisiteSkillId}-${edge.dependentSkillId}`,
        source: edge.prerequisiteSkillId,
        target: edge.dependentSkillId,
        animated: false,
        style: {
          stroke: edge.optional ? "var(--taupe)" : "var(--ice)",
          strokeDasharray: edge.optional ? "6 4" : undefined,
        },
      })),
    };
  }, [dependencies, readiness, selectedId]);

  return (
    <div className={`${className} w-full overflow-hidden rounded-2xl border border-ice bg-frost`}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        minZoom={0.35}
        nodesConnectable={false}
        nodesDraggable={false}
        elementsSelectable
        panOnDrag
        zoomOnScroll
        onNodeClick={(_, node) => onSelect(node.id)}
      >
        <Background color="var(--ice)" gap={18} />
        <Controls />
      </ReactFlow>
    </div>
  );
}
