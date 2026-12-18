import dagre from "@dagrejs/dagre";

export interface LayoutNode {
  id: string;
  width: number;
  height: number;
}

export interface LayoutEdge {
  source: string;
  target: string;
}

export interface PositionedNode extends LayoutNode {
  x: number;
  y: number;
}

const NODE_WIDTH = 180;
const NODE_HEIGHT = 64;

export function layoutLeftToRight(
  nodes: LayoutNode[],
  edges: LayoutEdge[],
): PositionedNode[] {
  const graph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: "LR", nodesep: 36, ranksep: 80 });

  for (const node of nodes) {
    graph.setNode(node.id, {
      width: node.width || NODE_WIDTH,
      height: node.height || NODE_HEIGHT,
    });
  }

  for (const edge of edges) {
    graph.setEdge(edge.source, edge.target);
  }

  dagre.layout(graph);

  return nodes.map((node) => {
    const placed = graph.node(node.id);
    const width = node.width || NODE_WIDTH;
    const height = node.height || NODE_HEIGHT;
    return {
      ...node,
      width,
      height,
      x: placed.x - width / 2,
      y: placed.y - height / 2,
    };
  });
}

export const GRAPH_NODE_SIZE = {
  width: NODE_WIDTH,
  height: NODE_HEIGHT,
};
