const {
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo
} = React;
if (!window.ReactFlow || !window.ReactFlow.ReactFlow) {
  const el = document.getElementById('crash');
  el.style.display = 'block';
  el.textContent = 'React Flow не загрузился с CDN. Проверь интернет или открой prototype.html через локальный сервер (file:// иногда блокирует CDN). См. инструкцию внизу.';
  throw new Error('React Flow not available');
}
const {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  useReactFlow,
  BaseEdge,
  getBezierPath,
  EdgeLabelRenderer
} = window.ReactFlow;

// --------- utilities ----------
const uid = () => 'p_' + Math.random().toString(36).slice(2, 10);
const eid = () => 'e_' + Math.random().toString(36).slice(2, 10);
function initials(p) {
  const a = (p.firstName || '').trim()[0] || '';
  const b = (p.lastName || '').trim()[0] || '';
  return (a + b).toUpperCase() || '?';
}
function formatYears(p) {
  const b = p.birthYear || '';
  const d = p.deathYear || '';
  if (!b && !d) return '';
  if (b && !d) return `р. ${b}`;
  if (!b && d) return `† ${d}`;
  return `${b}–${d}`;
}

// --------- demo tree ----------
function buildDemoTree() {
  const ivan = {
    id: uid(),
    firstName: 'Иван',
    lastName: 'Петров',
    birthYear: 1920,
    deathYear: 1998,
    place: 'Москва',
    tags: ['ветка отца']
  };
  const maria = {
    id: uid(),
    firstName: 'Мария',
    lastName: 'Петрова',
    birthYear: 1924,
    deathYear: 2005,
    place: 'Москва',
    tags: ['ветка отца']
  };
  const sergey = {
    id: uid(),
    firstName: 'Сергей',
    lastName: 'Петров',
    birthYear: 1948,
    place: 'Москва'
  };
  const olga = {
    id: uid(),
    firstName: 'Ольга',
    lastName: 'Петрова',
    birthYear: 1952,
    place: 'Ленинград',
    tags: ['ветка мамы']
  };
  const anna = {
    id: uid(),
    firstName: 'Анна',
    lastName: 'Петрова',
    birthYear: 1975,
    place: 'Москва'
  };
  const dmitry = {
    id: uid(),
    firstName: 'Дмитрий',
    lastName: 'Петров',
    birthYear: 1978,
    place: 'Москва'
  };
  const personas = [ivan, maria, sergey, olga, anna, dmitry];

  // позиции для приятной начальной раскладки (3 поколения)
  const positions = {
    [ivan.id]: {
      x: 80,
      y: 40
    },
    [maria.id]: {
      x: 360,
      y: 40
    },
    [sergey.id]: {
      x: 80,
      y: 260
    },
    [olga.id]: {
      x: 360,
      y: 260
    },
    [anna.id]: {
      x: 80,
      y: 480
    },
    [dmitry.id]: {
      x: 360,
      y: 480
    }
  };
  const relationships = [{
    id: eid(),
    type: 'partner',
    unionType: 'marriage',
    from: ivan.id,
    to: maria.id,
    startYear: 1946
  }, {
    id: eid(),
    type: 'partner',
    unionType: 'marriage',
    from: sergey.id,
    to: olga.id,
    startYear: 1973
  }, {
    id: eid(),
    type: 'parent-child',
    from: ivan.id,
    to: sergey.id
  }, {
    id: eid(),
    type: 'parent-child',
    from: maria.id,
    to: sergey.id
  }, {
    id: eid(),
    type: 'parent-child',
    from: sergey.id,
    to: anna.id
  }, {
    id: eid(),
    type: 'parent-child',
    from: olga.id,
    to: anna.id
  }, {
    id: eid(),
    type: 'parent-child',
    from: sergey.id,
    to: dmitry.id
  }, {
    id: eid(),
    type: 'parent-child',
    from: olga.id,
    to: dmitry.id
  }];
  return {
    personas,
    positions,
    relationships
  };
}

// --------- persistence ----------
const DB_NAME = 'gentree';
const STORE = 'tree';
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function saveTree(state) {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(state, 'current');
    return new Promise(res => tx.oncomplete = () => res(true));
  } catch (e) {
    console.warn('save failed', e);
  }
}
async function loadTree() {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get('current');
    return new Promise(res => {
      req.onsuccess = () => res(req.result || null);
      req.onerror = () => res(null);
    });
  } catch (e) {
    return null;
  }
}
async function clearTree() {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete('current');
    return new Promise(res => tx.oncomplete = () => res(true));
  } catch (e) {}
}

// --------- person node component ----------
function PersonNode({
  data,
  selected
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: 'pnode' + (selected ? ' selected' : '')
  }, /*#__PURE__*/React.createElement(Handle, {
    type: "target",
    position: Position.Top,
    id: "top"
  }), /*#__PURE__*/React.createElement(Handle, {
    type: "source",
    position: Position.Bottom,
    id: "bottom"
  }), /*#__PURE__*/React.createElement(Handle, {
    type: "source",
    position: Position.Left,
    id: "left",
    style: {
      top: '40%'
    }
  }), /*#__PURE__*/React.createElement(Handle, {
    type: "source",
    position: Position.Right,
    id: "right",
    style: {
      top: '40%'
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "pnode-row"
  }, /*#__PURE__*/React.createElement("div", {
    className: "avatar"
  }, initials(data)), /*#__PURE__*/React.createElement("div", {
    className: "pnode-main"
  }, /*#__PURE__*/React.createElement("div", {
    className: "pnode-name"
  }, data.firstName, " ", data.lastName || ''), /*#__PURE__*/React.createElement("div", {
    className: "pnode-meta"
  }, formatYears(data), data.place ? ' · ' + data.place : ''))), data.tags && data.tags.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "pnode-tags"
  }, data.tags.map((t, i) => /*#__PURE__*/React.createElement("span", {
    className: "tag",
    key: i
  }, t))));
}

// --------- edge with relationship semantics ----------
function RelationshipEdge(props) {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    data,
    markerEnd,
    selected
  } = props;
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition
  });
  const type = data?.type || 'parent-child';
  const parentRole = data?.parentRole || 'biological';
  const endReason = data?.endReason;
  let stroke = '#6b7280';
  let strokeWidth = 1.8;
  let dasharray = undefined;
  let extraPath = null;
  let label = '';
  if (type === 'parent-child') {
    stroke = '#6b7280';
    if (parentRole === 'adoptive' || parentRole === 'foster' || parentRole === 'step') {
      dasharray = '6 5';
    }
  } else if (type === 'partner') {
    stroke = 'var(--marriage)';
    strokeWidth = 2;
    // double-line effect: render a second offset path
    extraPath = path; // re-render with offset via a parallel <path/>
    if (data?.unionType === 'marriage') {
      label = data.startYear ? '⚭ ' + data.startYear : '⚭';
    } else {
      label = '⚭?';
    }
    if (endReason === 'divorce') {
      dasharray = '4 6';
      label += ' · развод';
    }
  } else if (type === 'sibling') {
    stroke = '#cbd5e1';
    strokeWidth = 1.4;
    label = 'брат/сестра';
  } else {
    stroke = '#3b82f6';
    dasharray = '2 4';
    label = data?.customLabel || 'связь';
  }
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(BaseEdge, {
    id: id,
    path: path,
    markerEnd: markerEnd,
    style: {
      stroke,
      strokeWidth,
      strokeDasharray: dasharray
    }
  }), type === 'partner' && /*#__PURE__*/React.createElement("path", {
    d: path,
    fill: "none",
    stroke: stroke,
    strokeWidth: strokeWidth,
    strokeDasharray: dasharray,
    transform: "translate(0,4)",
    opacity: "0.7"
  }), label && /*#__PURE__*/React.createElement(EdgeLabelRenderer, null, /*#__PURE__*/React.createElement("div", {
    className: "edge-label",
    style: {
      position: 'absolute',
      transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
      pointerEvents: 'all'
    }
  }, label)));
}
const nodeTypes = {
  person: PersonNode
};
const edgeTypes = {
  relationship: RelationshipEdge
};

// --------- main app ----------
function App() {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [pendingConnection, setPendingConnection] = useState(null);
  const [toast, setToast] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const rfInstance = useRef(null);

  // ----- load from IndexedDB or demo -----
  useEffect(() => {
    (async () => {
      const saved = await loadTree();
      if (saved && saved.nodes && saved.nodes.length) {
        setNodes(saved.nodes);
        setEdges(saved.edges || []);
      } else {
        loadDemo();
      }
      setLoaded(true);
    })();
  }, []);

  // ----- auto-save -----
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => saveTree({
      nodes,
      edges
    }), 400);
    return () => clearTimeout(t);
  }, [nodes, edges, loaded]);
  function loadDemo() {
    const {
      personas,
      positions,
      relationships
    } = buildDemoTree();
    const ns = personas.map(p => ({
      id: p.id,
      type: 'person',
      position: positions[p.id] || {
        x: 0,
        y: 0
      },
      data: p
    }));
    const es = relationships.map(r => ({
      id: r.id,
      source: r.from,
      target: r.to,
      type: 'relationship',
      data: r,
      sourceHandle: r.type === 'partner' ? 'right' : 'bottom',
      targetHandle: r.type === 'partner' ? 'left' : 'top'
    }));
    setNodes(ns);
    setEdges(es);
  }

  // ----- React Flow handlers -----
  const onNodesChange = useCallback(changes => setNodes(nds => applyNodeChanges(changes, nds)), []);
  const onEdgesChange = useCallback(changes => setEdges(eds => applyEdgeChanges(changes, eds)), []);

  // when user finishes dragging from a handle to a handle
  const onConnect = useCallback(conn => {
    setPendingConnection(conn);
  }, []);
  function commitConnection(type, extra = {}) {
    if (!pendingConnection) return;
    const r = {
      id: eid(),
      type,
      from: pendingConnection.source,
      to: pendingConnection.target,
      ...extra
    };
    setEdges(eds => addEdge({
      id: r.id,
      source: r.from,
      target: r.to,
      type: 'relationship',
      data: r,
      sourceHandle: pendingConnection.sourceHandle,
      targetHandle: pendingConnection.targetHandle
    }, eds));
    setPendingConnection(null);
    showToast('Связь добавлена');
  }

  // ----- toolbar actions -----
  function addPerson() {
    const id = uid();
    // place near current viewport center
    const center = rfInstance.current?.screenToFlowPosition?.({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2
    }) || {
      x: 200,
      y: 200
    };
    const newNode = {
      id,
      type: 'person',
      position: {
        x: center.x - 110,
        y: center.y - 40
      },
      data: {
        id,
        firstName: 'Новая',
        lastName: 'Персона'
      }
    };
    setNodes(nds => [...nds, newNode]);
    setSelectedNodeId(id);
    showToast('Персона добавлена. Заполни в правой панели');
  }
  function deleteSelected() {
    if (!selectedNodeId) return;
    setNodes(nds => nds.filter(n => n.id !== selectedNodeId));
    setEdges(eds => eds.filter(e => e.source !== selectedNodeId && e.target !== selectedNodeId));
    setSelectedNodeId(null);
    showToast('Персона удалена');
  }
  async function resetAll() {
    if (!confirm('Стереть всё дерево и загрузить демо?')) return;
    await clearTree();
    loadDemo();
    setSelectedNodeId(null);
    showToast('Демо-дерево восстановлено');
  }
  function exportJSON() {
    const blob = new Blob([JSON.stringify({
      nodes,
      edges
    }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gentree-export.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON экспортирован');
  }
  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }

  // ----- side panel -----
  const selectedNode = nodes.find(n => n.id === selectedNodeId);
  function updateSelected(patch) {
    setNodes(nds => nds.map(n => n.id === selectedNodeId ? {
      ...n,
      data: {
        ...n.data,
        ...patch
      }
    } : n));
  }

  // ----- selection -----
  function onSelectionChange({
    nodes: sel
  }) {
    if (sel && sel.length === 1) setSelectedNodeId(sel[0].id);else if (!sel || sel.length === 0) setSelectedNodeId(null);
  }
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "topbar"
  }, /*#__PURE__*/React.createElement("div", {
    className: "brand"
  }, "GenTree ", /*#__PURE__*/React.createElement("small", null, "\u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F \u043A\u0430\u043D\u0432\u0430\u0441\u0430")), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-primary",
    onClick: addPerson
  }, "+ \u041F\u0435\u0440\u0441\u043E\u043D\u0430"), /*#__PURE__*/React.createElement("button", {
    className: "btn",
    onClick: deleteSelected,
    disabled: !selectedNodeId
  }, "\u0423\u0434\u0430\u043B\u0438\u0442\u044C"), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-ghost",
    onClick: exportJSON
  }, "\u042D\u043A\u0441\u043F\u043E\u0440\u0442 JSON"), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-ghost btn-danger",
    onClick: resetAll
  }, "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C"), /*#__PURE__*/React.createElement("div", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("div", {
    className: "hint"
  }, "\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438 \u043A\u0440\u0443\u0436\u043E\u043A \u043D\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435 \u2192 \u043A \u0434\u0440\u0443\u0433\u043E\u0439 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435, \u0447\u0442\u043E\u0431\u044B \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u0441\u0432\u044F\u0437\u044C")), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%'
    }
  }, /*#__PURE__*/React.createElement(ReactFlow, {
    nodes: nodes,
    edges: edges,
    onNodesChange: onNodesChange,
    onEdgesChange: onEdgesChange,
    onConnect: onConnect,
    onSelectionChange: onSelectionChange,
    onInit: inst => {
      rfInstance.current = inst;
    },
    nodeTypes: nodeTypes,
    edgeTypes: edgeTypes,
    fitView: true,
    fitViewOptions: {
      padding: 0.2
    },
    defaultEdgeOptions: {
      type: 'relationship'
    },
    proOptions: {
      hideAttribution: true
    }
  }, /*#__PURE__*/React.createElement(Background, {
    gap: 24,
    color: "#e8e3d8"
  }), /*#__PURE__*/React.createElement(MiniMap, {
    pannable: true,
    zoomable: true,
    nodeColor: () => '#cbd5e1',
    maskColor: "rgba(250,247,242,0.7)"
  }), /*#__PURE__*/React.createElement(Controls, {
    showInteractive: false
  }))), /*#__PURE__*/React.createElement("aside", {
    className: 'sidepanel' + (selectedNode ? ' open' : '')
  }, selectedNode && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "sidepanel-header"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "sidepanel-title"
  }, selectedNode.data.firstName, " ", selectedNode.data.lastName || ''), /*#__PURE__*/React.createElement("div", {
    className: "sidepanel-subtitle"
  }, formatYears(selectedNode.data) || 'даты не указаны', selectedNode.data.place ? ' · ' + selectedNode.data.place : '')), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-ghost",
    onClick: () => setSelectedNodeId(null)
  }, "\u2715")), /*#__PURE__*/React.createElement("div", {
    className: "sidepanel-body"
  }, /*#__PURE__*/React.createElement("div", {
    className: "field-row"
  }, /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "\u0418\u043C\u044F"), /*#__PURE__*/React.createElement("input", {
    value: selectedNode.data.firstName || '',
    onChange: e => updateSelected({
      firstName: e.target.value
    })
  })), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "\u0424\u0430\u043C\u0438\u043B\u0438\u044F"), /*#__PURE__*/React.createElement("input", {
    value: selectedNode.data.lastName || '',
    onChange: e => updateSelected({
      lastName: e.target.value
    })
  }))), /*#__PURE__*/React.createElement("div", {
    className: "field-row"
  }, /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "\u0413\u043E\u0434 \u0440\u043E\u0436\u0434\u0435\u043D\u0438\u044F"), /*#__PURE__*/React.createElement("input", {
    type: "number",
    value: selectedNode.data.birthYear || '',
    onChange: e => updateSelected({
      birthYear: e.target.value ? +e.target.value : undefined
    })
  })), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "\u0413\u043E\u0434 \u0441\u043C\u0435\u0440\u0442\u0438"), /*#__PURE__*/React.createElement("input", {
    type: "number",
    value: selectedNode.data.deathYear || '',
    onChange: e => updateSelected({
      deathYear: e.target.value ? +e.target.value : undefined
    })
  }))), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "\u041C\u0435\u0441\u0442\u043E"), /*#__PURE__*/React.createElement("input", {
    value: selectedNode.data.place || '',
    onChange: e => updateSelected({
      place: e.target.value
    }),
    placeholder: "\u041C\u043E\u0441\u043A\u0432\u0430, \u0418\u0440\u043A\u0443\u0442\u0441\u043A..."
  })), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "\u0411\u0438\u043E\u0433\u0440\u0430\u0444\u0438\u044F"), /*#__PURE__*/React.createElement("textarea", {
    rows: "5",
    value: selectedNode.data.bio || '',
    onChange: e => updateSelected({
      bio: e.target.value
    }),
    placeholder: "\u041A\u043E\u0440\u043E\u0442\u043A\u0430\u044F \u0431\u0438\u043E\u0433\u0440\u0430\u0444\u0438\u044F..."
  })), /*#__PURE__*/React.createElement("div", {
    className: "field"
  }, /*#__PURE__*/React.createElement("label", null, "\u0422\u0435\u0433\u0438 (\u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043F\u044F\u0442\u0443\u044E)"), /*#__PURE__*/React.createElement("input", {
    value: (selectedNode.data.tags || []).join(', '),
    onChange: e => updateSelected({
      tags: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
    }),
    placeholder: "\u0432\u0435\u0442\u043A\u0430 \u043E\u0442\u0446\u0430, \u0432\u043E\u0435\u043D\u043D\u044B\u0435..."
  })), /*#__PURE__*/React.createElement("div", {
    className: "panel-actions"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-danger",
    onClick: deleteSelected
  }, "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043F\u0435\u0440\u0441\u043E\u043D\u0443")), /*#__PURE__*/React.createElement("p", {
    style: {
      color: 'var(--muted)',
      fontSize: 12,
      marginTop: 20
    }
  }, "\u041C\u0435\u0434\u0438\u0430, \u0438\u0441\u0442\u043E\u0440\u0438\u0438 \u0438 \u0445\u0440\u043E\u043D\u043E\u043B\u043E\u0433\u0438\u044F \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F \u0432 \u043F\u043E\u043B\u043D\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0438 (\u044D\u0442\u0430\u043F\u044B 2\u20133 \u0432 ARCHITECTURE.md).")))), pendingConnection && /*#__PURE__*/React.createElement("div", {
    className: "modal-bg",
    onClick: () => setPendingConnection(null)
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("h3", null, "\u041A\u0430\u043A\u0430\u044F \u044D\u0442\u043E \u0441\u0432\u044F\u0437\u044C?"), /*#__PURE__*/React.createElement("div", {
    className: "options"
  }, /*#__PURE__*/React.createElement("div", {
    className: "option",
    onClick: () => commitConnection('parent-child', {
      parentRole: 'biological'
    })
  }, /*#__PURE__*/React.createElement("div", {
    className: "swatch",
    style: {
      background: '#6b7280'
    }
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "option-title"
  }, "\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044C \u2192 \u0440\u0435\u0431\u0451\u043D\u043E\u043A"), /*#__PURE__*/React.createElement("div", {
    className: "option-desc"
  }, "\u0411\u0438\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0441\u0432\u044F\u0437\u044C"))), /*#__PURE__*/React.createElement("div", {
    className: "option",
    onClick: () => commitConnection('parent-child', {
      parentRole: 'adoptive'
    })
  }, /*#__PURE__*/React.createElement("div", {
    className: "swatch",
    style: {
      background: '#6b7280',
      backgroundImage: 'repeating-linear-gradient(90deg,#6b7280 0,#6b7280 4px,transparent 4px,transparent 8px)'
    }
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "option-title"
  }, "\u0420\u043E\u0434\u0438\u0442\u0435\u043B\u044C \u2192 \u0440\u0435\u0431\u0451\u043D\u043E\u043A (\u043F\u0440\u0438\u0451\u043C\u043D\u044B\u0439)"), /*#__PURE__*/React.createElement("div", {
    className: "option-desc"
  }, "\u0423\u0441\u044B\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435, \u043E\u043F\u0435\u043A\u0430"))), /*#__PURE__*/React.createElement("div", {
    className: "option",
    onClick: () => commitConnection('partner', {
      unionType: 'marriage'
    })
  }, /*#__PURE__*/React.createElement("div", {
    className: "swatch",
    style: {
      background: 'var(--marriage)'
    }
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "option-title"
  }, "\u0411\u0440\u0430\u043A"), /*#__PURE__*/React.createElement("div", {
    className: "option-desc"
  }, "\u0421\u0443\u043F\u0440\u0443\u0433\u0438"))), /*#__PURE__*/React.createElement("div", {
    className: "option",
    onClick: () => commitConnection('partner', {
      unionType: 'partnership'
    })
  }, /*#__PURE__*/React.createElement("div", {
    className: "swatch",
    style: {
      background: 'var(--marriage)',
      opacity: .6
    }
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "option-title"
  }, "\u041F\u0430\u0440\u0442\u043D\u0451\u0440\u0441\u0442\u0432\u043E"), /*#__PURE__*/React.createElement("div", {
    className: "option-desc"
  }, "\u041D\u0435 \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0441\u043E\u044E\u0437"))), /*#__PURE__*/React.createElement("div", {
    className: "option",
    onClick: () => commitConnection('custom', {
      customLabel: 'крёстный'
    })
  }, /*#__PURE__*/React.createElement("div", {
    className: "swatch",
    style: {
      background: '#3b82f6'
    }
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "option-title"
  }, "\u0414\u0440\u0443\u0433\u0430\u044F \u0441\u0432\u044F\u0437\u044C"), /*#__PURE__*/React.createElement("div", {
    className: "option-desc"
  }, "\u041A\u0440\u0451\u0441\u0442\u043D\u044B\u0439, \u043E\u043F\u0435\u043A\u0443\u043D \u0438 \u0442.\u043F.")))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'flex-end'
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn btn-ghost",
    onClick: () => setPendingConnection(null)
  }, "\u041E\u0442\u043C\u0435\u043D\u0430")))), toast && /*#__PURE__*/React.createElement("div", {
    className: "toast"
  }, toast));
}
function Root() {
  return /*#__PURE__*/React.createElement(ReactFlowProvider, null, /*#__PURE__*/React.createElement(App, null));
}
ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(Root, null));