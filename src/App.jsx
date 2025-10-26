
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";

/**
 * Correcaminos del Tec Lerdo — Reparto de cafés con Dijkstra
 * Docente: Juan Aragón
 * - Ruta más corta entre origen y entregas en orden
 * - Nodos y aristas estilizados
 * - Flechas direccionales y animación del "correcaminos"
 */

export default function CorrecaminosTecLerdo() {
  const [nodes] = useState([
    { id: "Cafetería", x: 100, y: 220 },
    { id: "Edificio A", x: 240, y: 120 },
    { id: "Edificio B", x: 400, y: 160 },
    { id: "Biblioteca", x: 560, y: 240 },
    { id: "Laboratorios", x: 320, y: 300 },
    { id: "Talleres", x: 160, y: 340 },
    { id: "Auditorio", x: 480, y: 300 },
  ]);

  const [edges] = useState([
    { from: "Cafetería", to: "Edificio A", weight: 120 },
    { from: "Edificio A", to: "Edificio B", weight: 160 },
    { from: "Edificio A", to: "Laboratorios", weight: 130 },
    { from: "Edificio B", to: "Biblioteca", weight: 180 },
    { from: "Laboratorios", to: "Talleres", weight: 100 },
    { from: "Cafetería", to: "Talleres", weight: 140 },
    { from: "Laboratorios", to: "Auditorio", weight: 110 },
    { from: "Edificio B", to: "Auditorio", weight: 120 },
    { from: "Auditorio", to: "Biblioteca", weight: 140 },
  ]);

  const [start, setStart] = useState("Cafetería");
  const [deliveries, setDeliveries] = useState(["Edificio B", "Biblioteca"]);
  const [newStop, setNewStop] = useState("Edificio A");

  const [path, setPath] = useState([]);
  const [total, setTotal] = useState(0);
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [runnerIndex, setRunnerIndex] = useState(0);
  const [runnerTarget, setRunnerTarget] = useState({ x: 0, y: 0 });
  const moveKeyRef = useRef(0);

  const nodesById = useMemo(() => {
    const m = new Map();
    nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [nodes]);

  const adjacency = useMemo(() => {
    const adj = new Map();
    nodes.forEach((n) => adj.set(n.id, []));
    edges.forEach((e) => {
      const u = nodesById.get(e.from);
      const v = nodesById.get(e.to);
      if (!u || !v) return;
      adj.get(e.from).push({ to: e.to, w: e.weight });
      adj.get(e.to).push({ to: e.from, w: e.weight });
    });
    return adj;
  }, [edges, nodesById, nodes]);

  const say = (t) => setLog((p) => [...p, t]);

  // Dijkstra O(V^2) — sin colas de prioridad para mantenerlo didáctico
  const dijkstra = (s, t) => {
    const dist = new Map();
    const parent = new Map();
    const used = new Set();
    nodes.forEach((n) => dist.set(n.id, Infinity));
    if (!nodesById.get(s) || !nodesById.get(t)) return { dist, parent };
    dist.set(s, 0);

    while (used.size < nodes.length) {
      let best = null, bestD = Infinity;
      for (const [id, d] of dist) if (!used.has(id) && d < bestD) { best = id; bestD = d; }
      if (best === null || bestD === Infinity) break;
      used.add(best);
      if (best === t) break;
      (adjacency.get(best) || []).forEach(({ to, w: weight }) => {
        const nd = bestD + weight;
        if (nd < dist.get(to)) { dist.set(to, nd); parent.set(to, best); }
      });
    }
    return { dist, parent };
  };

  const reconstruct = (parent, s, t) => {
    const arr = [];
    let cur = t;
    while (cur && cur !== s) { arr.push(cur); cur = parent.get(cur); if (!cur) break; }
    if (cur === s) arr.push(s);
    return arr.reverse();
  };

  const edgeWeight = (u, v) => {
    const e = edges.find(E => (E.from === u && E.to === v) || (E.from === v && E.to === u));
    return e ? e.weight : Infinity;
  };

  const sumPath = (p) => {
    if (!p || p.length < 2) return 0;
    let s = 0;
    for (let i = 0; i < p.length - 1; i++) s += edgeWeight(p[i], p[i+1]);
    return s;
  };

  const computeRoute = () => {
    setLog([]);
    let totalDist = 0;
    let full = [];
    let current = start;
    for (const stop of deliveries) {
      const { parent } = dijkstra(current, stop);
      const p = reconstruct(parent, current, stop);
      if (!p.length || p[0] !== current || p[p.length-1] !== stop) {
        say(`No existe ruta desde ${current} a ${stop}.`);
        return;
      }
      if (full.length === 0) full.push(...p);
      else full.push(...p.slice(1));
      totalDist += sumPath(p);
      current = stop;
    }
    setPath(full);
    setTotal(totalDist);
    say(`Ruta más corta: ${full.join(" → ")}`);
    say(`Distancia total: ${totalDist} m`);
    const n0 = nodesById.get(full[0]);
    if (n0) setRunnerTarget({ x: n0.x, y: n0.y });
  };

  useEffect(() => {
    if (!running) return;
    if (runnerIndex >= path.length - 1) { setRunning(false); return; }
    const a = nodesById.get(path[runnerIndex]);
    const b = nodesById.get(path[runnerIndex + 1]);
    if (!a || !b) { setRunning(false); return; }
    setRunnerTarget({ x: b.x, y: b.y });
  }, [runnerIndex, running, path, nodesById]);

  const segmentDuration = useMemo(() => {
    if (!path || path.length < 2) return 0.3;
    const i = runnerIndex;
    if (i >= path.length - 1) return 0.3;
    const a = nodesById.get(path[i]);
    const b = nodesById.get(path[i+1]);
    const dx = a.x - b.x, dy = a.y - b.y;
    const len = Math.sqrt(dx*dx + dy*dy);
    return Math.max(0.3, Math.min(3, len / 120));
  }, [path, runnerIndex, nodesById]);

  const addDelivery = () => {
    if (!newStop || deliveries.includes(newStop)) return;
    setDeliveries((d) => [...d, newStop]);
  };
  const removeDelivery = (id) => setDeliveries((d) => d.filter((x) => x !== id));
  const clearDeliveries = () => setDeliveries([]);

  return (
    <main className="page">
      <div className="header">
        <img src="/logo_tec_lerdo.png" className="logo" alt="Tec Lerdo" />
        <div>
          <h1>Correcaminos del Tec Lerdo — Reparto de cafés con Dijkstra</h1>
          <p>Materia: Estructura de Datos • Docente: Juan Aragón</p>
        </div>
      </div>

      <div className="controls">
        <label>Origen
          <select value={start} onChange={(e) => setStart(e.target.value)}>
            {nodes.map(n => <option key={n.id} value={n.id}>{n.id}</option>)}
          </select>
        </label>

        <label>Agregar entrega
          <select value={newStop} onChange={(e) => setNewStop(e.target.value)}>
            {nodes.map(n => <option key={n.id} value={n.id}>{n.id}</option>)}
          </select>
        </label>
        <button onClick={addDelivery}>Añadir</button>
        <button onClick={clearDeliveries} className="secondary">Limpiar entregas</button>
        <button onClick={computeRoute} className="primary">Calcular ruta</button>
        <button onClick={() => { setRunning(true); setRunnerIndex(0); moveKeyRef.current += 1; }} disabled={!path.length} className="primary">Iniciar animación</button>
      </div>

      <div className="deliveries">
        <span className="bold">Entregas (en orden):</span>{" "}
        {deliveries.length === 0 ? "Ninguna" : deliveries.map(d => (
          <span key={d} className="chip">{d} <button onClick={() => removeDelivery(d)}>remover</button></span>
        ))}
      </div>

      <div className="canvas">
        <svg className="svg">
          {edges.map((e, i) => {
            const u = nodesById.get(e.from);
            const v = nodesById.get(e.to);
            if (!u || !v) return null;
            const onPath = path.includes(e.from) && path.includes(e.to);
            return (
              <g key={i}>
                <line x1={u.x} y1={u.y} x2={v.x} y2={v.y}
                      stroke={onPath ? "#059669" : "#8B5E3C"}
                      strokeWidth={onPath ? 5 : 3}
                      markerEnd={onPath ? "url(#arrow-green)" : "url(#arrow-brown)"}
                      opacity="0.95" />
                <text x={(u.x+v.x)/2} y={(u.y+v.y)/2 - 8} fill="#111" fontSize="12" fontWeight="600">
                  {e.weight} m
                </text>
              </g>
            );
          })}
          <defs>
            <marker id="arrow-brown" markerWidth="12" markerHeight="8" refX="10" refY="4" orient="auto">
              <polygon points="0 0, 12 4, 0 8" fill="#8B5E3C" />
            </marker>
            <marker id="arrow-green" markerWidth="12" markerHeight="8" refX="10" refY="4" orient="auto">
              <polygon points="0 0, 12 4, 0 8" fill="#059669" />
            </marker>
          </defs>
        </svg>

        {nodes.map(n => (
          <motion.div key={n.id}
            className={`node ${path.includes(n.id) ? "onpath" : ""}`}
            style={{ left: n.x - 28, top: n.y - 28 }}
            initial={{ scale: 0 }} animate={{ scale: 1 }}>
            {n.id}
          </motion.div>
        ))}

        {path.length > 0 && (
          <motion.div key={moveKeyRef.current} className="runner"
            initial={false}
            animate={{ left: runnerTarget.x - 10, top: runnerTarget.y - 10 }}
            transition={{ duration: segmentDuration, ease: "easeInOut" }}
            onAnimationComplete={() => {
              if (!running) return;
              const next = runnerIndex + 1;
              if (next <= path.length - 1) setRunnerIndex(next);
              else setRunning(false);
            }}>
            🏃‍♂️☕
          </motion.div>
        )}
      </div>

      <div className="panel">
        <h3>Narrador</h3>
        {log.length === 0 ? (
          <div>Seleccione el origen, agregue entregas y calcule la ruta. Luego inicie la animación.</div>
        ) : log.map((l, i) => <div key={i}>{l}</div>)}
        {path.length > 0 && <div className="total">Total: <b>{total} m</b></div>}
      </div>
    </main>
  );
}
