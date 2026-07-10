import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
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
import { bloodlineOf, type Bloodline } from './bloodline';
import { mediaCountsFor } from './mediaCounts';
import { RelationshipEdge } from './RelationshipEdge';
import { SearchPalette } from './SearchPalette';
import { ConnectionTypeModal, type ConnectionDraft } from '../modals/ConnectionTypeModal';
import { renderPosterPng } from '../export/poster';
import { useTreeStore } from '../store/treeStore';
import { toast } from '../ui/dialog';
import type { Persona, Relationship, RelationshipType } from '../types';

const nodeTypes = { person: PersonNode };
const edgeTypes = { rel: RelationshipEdge };

// Cache of React Flow node objects keyed by the immutable persona they render.
// A persona's object identity changes whenever its data (incl. mediaIds)
// changes, so reusing the cached node for an unchanged persona keeps its `data`
// reference stable — meaning a mutation to one persona re-renders only that
// node, not every node on the canvas. Keyed by object identity and weakly held,
// so removed personas are garbage-collected automatically.
const nodeCache = new WeakMap<Persona, { hidden: boolean; dimmed: boolean; node: Node }>();

function CanvasInner() {
  const tree = useTreeStore((s) => s.tree);
  const filters = useTreeStore((s) => s.filters);
  const bloodlineMode = useTreeStore((s) => s.bloodlineMode);
  const selectedPersonaId = useTreeStore((s) => s.selectedPersonaId);
  const exportPngSignal = useTreeStore((s) => s.exportPngSignal);
  const fitViewSignal = useTreeStore((s) => s.fitViewSignal);
  const focusPersonaSignal = useTreeStore((s) => s.focusPersonaSignal);
  const focusPersonaId = useTreeStore((s) => s.focusPersonaId);
  const openEdgePanel = useTreeStore((s) => s.openEdgePanel);
  const setEditingEdge = useTreeStore((s) => s.setEditingEdge);
  const { fitView, setCenter } = useReactFlow();
  const didInitialFit = useRef(false);

  useEffect(() => {
    if (fitViewSignal > 0) {
      const t = setTimeout(() => fitView({ duration: 400, padding: 0.2 }), 50);
      return () => clearTimeout(t);
    }
  }, [fitViewSignal, fitView]);

  useEffect(() => {
    if (focusPersonaSignal === 0 || !focusPersonaId || !tree) return;
    const persona = tree.personas[focusPersonaId];
    if (!persona) return;
    const t = setTimeout(() => {
      setCenter(persona.position.x + 110, persona.position.y + 55, {
        zoom: 1,
        duration: 500,
      });
    }, 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusPersonaSignal]);

  const onInit = useCallback(() => {
    if (didInitialFit.current) return;
    didInitialFit.current = true;
    // Wait one frame for nodes to be measured, then fit them all.
    requestAnimationFrame(() => fitView({ duration: 0, padding: 0.2 }));
  }, [fitView]);

  const { getNodes } = useReactFlow();
  useEffect(() => {
    if (exportPngSignal === 0) return;
    const treeName = useTreeStore.getState().tree?.name || 'tree';
    void renderPosterPng(getNodes())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${treeName}.png`;
        a.click();
        URL.revokeObjectURL(url);
        toast('PNG-постер сохранён');
      })
      .catch((err: unknown) => {
        toast(`Не удалось экспортировать PNG: ${(err as Error).message}`, 'error');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exportPngSignal]);
  const movePersona = useTreeStore((s) => s.movePersona);
  const deletePersona = useTreeStore((s) => s.deletePersona);
  const addRelationship = useTreeStore((s) => s.addRelationship);
  const setSelected = useTreeStore((s) => s.setSelected);
  const openPanel = useTreeStore((s) => s.openPanel);
  const setViewport = useTreeStore((s) => s.setViewport);
  const pushHistory = useTreeStore((s) => s.pushHistory);
  // Track whether we've already snapshotted history for the in-progress drag.
  const dragSnapshotted = useRef(false);

  const [draft, setDraft] = useState<ConnectionDraft | null>(null);

  const matchesFilters = (p: Persona): boolean => {
    if (filters.tag && !(p.tags ?? []).includes(filters.tag)) return false;
    if (filters.livingOnly && (p.deathDate?.year || p.isLiving === false)) return false;
    if (filters.withMediaOnly && p.mediaIds.length === 0) return false;
    return true;
  };

  // Bloodline mode: with a persona selected, everyone outside their direct
  // ancestor/descendant chain is dimmed so the blood relatives pop out.
  const bloodline: Bloodline | null = useMemo(() => {
    if (!bloodlineMode || !selectedPersonaId || !tree?.personas[selectedPersonaId]) return null;
    return bloodlineOf(selectedPersonaId, tree.relationships);
  }, [bloodlineMode, selectedPersonaId, tree]);

  const nodes: Node[] = useMemo(() => {
    if (!tree) return [];
    const media = tree.media;
    return Object.values(tree.personas).map<Node>((p: Persona) => {
      const hidden = !matchesFilters(p);
      const dimmed = bloodline ? !bloodline.personaIds.has(p.id) : false;
      const cached = nodeCache.get(p);
      // Reuse the cached node when this exact persona object and its filtered
      // visibility / bloodline dimming are unchanged; rebuild (and re-cache)
      // otherwise.
      if (cached && cached.hidden === hidden && cached.dimmed === dimmed) return cached.node;
      const node: Node = {
        id: p.id,
        type: 'person',
        position: p.position,
        data: {
          persona: p,
          mediaCounts: mediaCountsFor(p.mediaIds, media),
          storyCount: p.storyIds.length,
          dimmed,
        },
        hidden,
      };
      nodeCache.set(p, { hidden, dimmed, node });
      return node;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, filters, bloodline]);

  const edges: Edge[] = useMemo(() => {
    if (!tree) return [];
    return Object.values(tree.relationships).map<Edge>((r: Relationship) => {
      const lateral =
        r.type === 'partner' || r.type === 'custom' || r.type === 'sibling';
      const sourceHandle = lateral ? 'right' : 'bottom';
      const targetHandle = lateral ? 'left' : 'top';
      return {
        id: r.id,
        type: 'rel',
        source: r.fromPersonaId,
        target: r.toPersonaId,
        sourceHandle,
        targetHandle,
        data: {
          relationship: r,
          dimmed: bloodline ? !bloodline.relationshipIds.has(r.id) : false,
        },
      };
    });
  }, [tree, bloodline]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const c of changes) {
        if (c.type === 'position' && c.position) {
          if (c.dragging && !dragSnapshotted.current) {
            // First frame of a drag — snapshot the pre-drag tree once.
            pushHistory();
            dragSnapshotted.current = true;
          } else if (!c.dragging) {
            // Drag ended (or programmatic move). Reset the latch so the next
            // drag pushes its own snapshot.
            dragSnapshotted.current = false;
          }
          movePersona(c.id, c.position);
        } else if (c.type === 'remove') {
          deletePersona(c.id);
        }
      }
    },
    [movePersona, deletePersona, pushHistory]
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

  const onEdgeClick: EdgeMouseHandler = useCallback(
    (_e, e) => openEdgePanel(e.id),
    [openEdgePanel]
  );

  const onEdgeDoubleClick: EdgeMouseHandler = useCallback(
    (_e, e) => setEditingEdge(e.id),
    [setEditingEdge]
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
        onInit={onInit}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        onNodeDoubleClick={onNodeDoubleClick}
        onEdgeClick={onEdgeClick}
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

      <SearchPalette />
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
