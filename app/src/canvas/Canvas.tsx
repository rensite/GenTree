import { useCallback, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type Connection,
  type Edge,
  type EdgeMouseHandler,
  type Node,
  type NodeMouseHandler,
  type NodeChange,
  type OnSelectionChangeFunc,
  type Viewport,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { PersonNode } from './PersonNode';
import { RelationshipEdge } from './RelationshipEdge';
import { ConnectionTypeModal, type ConnectionDraft } from '../modals/ConnectionTypeModal';
import { useTreeStore } from '../store/treeStore';
import type { Persona, Relationship, RelationshipType } from '../types';

const nodeTypes = { person: PersonNode };
const edgeTypes = { rel: RelationshipEdge };

function CanvasInner() {
  const tree = useTreeStore((s) => s.tree);
  const movePersona = useTreeStore((s) => s.movePersona);
  const deletePersona = useTreeStore((s) => s.deletePersona);
  const deleteRelationship = useTreeStore((s) => s.deleteRelationship);
  const addRelationship = useTreeStore((s) => s.addRelationship);
  const setSelected = useTreeStore((s) => s.setSelected);
  const openPanel = useTreeStore((s) => s.openPanel);
  const setViewport = useTreeStore((s) => s.setViewport);

  const [draft, setDraft] = useState<ConnectionDraft | null>(null);

  const nodes: Node[] = useMemo(() => {
    if (!tree) return [];
    return Object.values(tree.personas).map<Node>((p: Persona) => ({
      id: p.id,
      type: 'person',
      position: p.position,
      data: { persona: p },
    }));
  }, [tree]);

  const edges: Edge[] = useMemo(() => {
    if (!tree) return [];
    return Object.values(tree.relationships).map<Edge>((r: Relationship) => ({
      id: r.id,
      type: 'rel',
      source: r.fromPersonaId,
      target: r.toPersonaId,
      data: { relationship: r },
    }));
  }, [tree]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const c of changes) {
        if (c.type === 'position' && c.position && !c.dragging) {
          movePersona(c.id, c.position);
        } else if (c.type === 'position' && c.position && c.dragging) {
          movePersona(c.id, c.position);
        } else if (c.type === 'remove') {
          deletePersona(c.id);
        }
      }
    },
    [movePersona, deletePersona]
  );

  const onConnect = useCallback((conn: Connection) => {
    if (conn.source && conn.target && conn.source !== conn.target) {
      setDraft({ from: conn.source, to: conn.target });
    }
  }, []);

  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (_e, n) => openPanel(n.id),
    [openPanel]
  );

  const onEdgeDoubleClick: EdgeMouseHandler = useCallback(
    (_e, e) => {
      if (confirm('Удалить связь?')) deleteRelationship(e.id);
    },
    [deleteRelationship]
  );

  const onSelectionChange: OnSelectionChangeFunc = useCallback(
    ({ nodes }) => setSelected(nodes[0]?.id ?? null),
    [setSelected]
  );

  const onMoveEnd = useCallback(
    (_e: unknown, v: Viewport) => setViewport(v),
    [setViewport]
  );

  if (!tree) return null;

  return (
    <>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={tree.canvas.viewport}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        onNodeDoubleClick={onNodeDoubleClick}
        onEdgeDoubleClick={onEdgeDoubleClick}
        onSelectionChange={onSelectionChange}
        onMoveEnd={onMoveEnd}
        proOptions={{ hideAttribution: true }}
        fitView={false}
      >
        <Background gap={24} color="#e5e2dc" />
        <Controls />
        <MiniMap pannable zoomable maskColor="rgba(250,247,242,0.6)" />
      </ReactFlow>

      {draft && (
        <ConnectionTypeModal
          draft={draft}
          onCancel={() => setDraft(null)}
          onPick={(type: RelationshipType, extra) => {
            addRelationship(draft.from, draft.to, type, extra);
            setDraft(null);
          }}
        />
      )}
    </>
  );
}

export function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
