/**
 * kdtree.js (módulo UI) — Árbol 2D (k-d tree, k=2) para puntos del plano.
 * Alterna el eje de comparación por nivel (X en pares, Y en impares). Muestra
 * el plano con las líneas de partición y el árbol binario.
 */

import { StepPlayer } from "../engine.js";
import {
  SIZE,
  kdInsert,
  kdInsertSteps,
  kdSearchSteps,
  kdDelete,
  kdDeleteSteps,
  kdCount,
  kdHeight,
} from "../algorithms/spatial.js";

export function renderKdTree(container) {
  let root = null;
  const PX = 26;
  const PAD = 24;

  container.innerHTML = `
    <section class="panel">
      <h2 id="kd-titulo" tabindex="-1">Árbol 2D (k-d tree)</h2>
      <p>
        Un <strong>árbol 2D</strong> organiza puntos del plano alternando el eje
        de comparación por nivel: en los niveles pares compara por <strong>X</strong>
        (línea vertical de corte) y en los impares por <strong>Y</strong> (línea
        horizontal). Así cada punto parte el plano en dos.
      </p>

      <div class="controls">
        <button class="btn secondary" id="rebuild">Vaciar árbol</button>
        <button class="btn secondary" id="random">Punto aleatorio</button>
      </div>

      <div class="controls">
        <label>X:
          <input class="input" id="x-input" type="number" min="0" max="${SIZE - 1}" style="width:70px" placeholder="0–${SIZE - 1}" />
        </label>
        <label>Y:
          <input class="input" id="y-input" type="number" min="0" max="${SIZE - 1}" style="width:70px" placeholder="0–${SIZE - 1}" />
        </label>
        <button class="btn" id="insert">Insertar</button>
        <button class="btn secondary" id="search">Buscar</button>
        <button class="btn secondary" id="delete">🗑 Eliminar</button>
      </div>

      <div class="legend">
        <span class="legend-item"><span class="swatch" style="border-color:var(--accent-2)"></span> Corte por X</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--accent)"></span> Corte por Y</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--compare)"></span> Visitando</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--found)"></span> Encontrado</span>
      </div>

      <div class="stat-row">
        <span class="stat">Puntos: <strong id="stat-count">0</strong></span>
        <span class="stat">Altura: <strong id="stat-height">0</strong></span>
      </div>

      <div class="grid-2">
        <div><h4 style="color:var(--accent);margin:0 0 .3rem;">Plano con particiones</h4><div class="plane-viz" id="plane"></div></div>
        <div><h4 style="color:var(--accent);margin:0 0 .3rem;">Árbol 2D</h4><div class="tree-viz" id="tree"></div></div>
      </div>

      <div class="controls">
        <button class="btn" id="play">▶ Reproducir</button>
        <button class="btn secondary" id="prev">⏮ Anterior</button>
        <button class="btn secondary" id="next">Siguiente ⏭</button>
        <label>Velocidad:
          <select class="select" id="speed">
            <option value="1200">Lenta</option>
            <option value="700" selected>Normal</option>
            <option value="300">Rápida</option>
          </select>
        </label>
        <span class="hint" id="step-counter"></span>
      </div>

      <div class="status-bar" id="status">Inserta puntos (x, y).</div>
    </section>

    <section class="panel">
      <h3 style="margin-top:0;">Registro de pasos</h3>
      <div class="log" id="log"></div>
    </section>
  `;

  const el = {
    titulo: container.querySelector("#kd-titulo"),
    rebuild: container.querySelector("#rebuild"),
    random: container.querySelector("#random"),
    xInput: container.querySelector("#x-input"),
    yInput: container.querySelector("#y-input"),
    insert: container.querySelector("#insert"),
    search: container.querySelector("#search"),
    delete: container.querySelector("#delete"),
    statCount: container.querySelector("#stat-count"),
    statHeight: container.querySelector("#stat-height"),
    plane: container.querySelector("#plane"),
    tree: container.querySelector("#tree"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
    log: container.querySelector("#log"),
  };

  const sx = (x) => PAD + x * PX;
  const sy = (y) => PAD + (SIZE - 1 - y) * PX;

  // --- Plano con las líneas de partición del k-d tree ---
  function renderPlane(step) {
    const w = PAD * 2 + SIZE * PX, h = PAD * 2 + SIZE * PX;
    let svg = "";
    // Borde del plano.
    svg += `<rect class="grid-line" x="${PAD}" y="${PAD}" width="${SIZE * PX}" height="${SIZE * PX}" fill="none" />`;
    // Etiquetas de ejes (cada 2 unidades).
    for (let v = 0; v < SIZE; v += 2) {
      svg += `<text class="axis-label" x="${sx(v) - 3}" y="${PAD + SIZE * PX + 14}">${v}</text>`;
      svg += `<text class="axis-label" x="4" y="${sy(v) + 3}">${v}</text>`;
    }
    // Líneas de corte recursivas, limitadas al rectángulo del nodo.
    (function draw(node, depth, x0, x1, y0, y1) {
      if (!node) return;
      const axis = depth % 2;
      if (axis === 0) {
        // corte vertical en x = node.x, dentro de [y0, y1]
        svg += `<line class="kd-split-x" x1="${sx(node.x)}" y1="${sy(y1)}" x2="${sx(node.x)}" y2="${sy(y0)}" />`;
        draw(node.left, depth + 1, x0, node.x, y0, y1);
        draw(node.right, depth + 1, node.x, x1, y0, y1);
      } else {
        // corte horizontal en y = node.y, dentro de [x0, x1]
        svg += `<line class="kd-split-y" x1="${sx(x0)}" y1="${sy(node.y)}" x2="${sx(x1)}" y2="${sy(node.y)}" />`;
        draw(node.left, depth + 1, x0, x1, y0, node.y);
        draw(node.right, depth + 1, x0, x1, node.y, y1);
      }
    })(root, 0, 0, SIZE - 1, 0, SIZE - 1);

    // Puntos.
    (function pts(node) {
      if (!node) return;
      let cls = "pt";
      if (step) {
        if (step.deleting === node.id) cls += " deleting";
        else if (step.found && step.nodeId === node.id) cls += " found";
        else if (step.nodeId === node.id) cls += " query";
      }
      svg += `<circle class="${cls}" cx="${sx(node.x)}" cy="${sy(node.y)}" r="6" />`;
      svg += `<text class="pt-label" x="${sx(node.x)}" y="${sy(node.y) - 9}">${node.x},${node.y}</text>`;
      pts(node.left); pts(node.right);
    })(root);

    el.plane.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svg}</svg>`;
  }

  // --- Árbol binario del k-d tree ---
  function renderTree(step) {
    if (!root) { el.tree.innerHTML = `<p class="hint" style="padding:1rem;text-align:center;">Árbol vacío.</p>`; return; }
    const levelH = 64, nodeR = 20;
    let x = 0;
    (function assign(n, depth) {
      if (!n) return;
      assign(n.left, depth + 1);
      n._x = x++ * 60 + 36;
      n._y = depth * levelH + 32;
      assign(n.right, depth + 1);
    })(root, 0);
    const nodes = [], edges = [];
    (function collect(n, parent) {
      if (!n) return;
      nodes.push(n); if (parent) edges.push({ from: parent, to: n });
      collect(n.left, n); collect(n.right, n);
    })(root, null);
    const pathSet = new Set(step && step.path ? step.path : []);
    const w = Math.max(x * 60 + 36, 240), h = kdHeight(root) * levelH + 40;
    const svgE = edges.map((e) => `<line class="tree-edge" x1="${e.from._x}" y1="${e.from._y}" x2="${e.to._x}" y2="${e.to._y}" />`).join("");
    const svgN = nodes.map((n) => {
      let cls = "tree-node";
      if (step) {
        if (step.deleting === n.id) cls += " deleting";
        else if (step.found && step.nodeId === n.id) cls += " found";
        else if (step.nodeId === n.id) cls += " visiting";
        else if (pathSet.has(n.id)) cls += " path";
      }
      return `<g class="${cls}"><circle cx="${n._x}" cy="${n._y}" r="${nodeR}" /><text x="${n._x}" y="${n._y}">${n.x},${n.y}</text></g>`;
    }).join("");
    el.tree.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svgE}${svgN}</svg>`;
  }

  function renderStats() {
    el.statCount.textContent = kdCount(root);
    el.statHeight.textContent = kdHeight(root);
  }
  function renderLog(steps, idx) {
    el.log.innerHTML = steps.map((s, i) => `<div class="log-entry ${i === idx ? "active" : ""}">${i}. ${escapeHtml(s.message)}</div>`).join("");
    const a = el.log.querySelector(".log-entry.active");
    if (a) el.log.scrollTop = a.offsetTop - el.log.offsetTop - el.log.clientHeight / 2;
  }

  let steps = [];
  let onDone = null;
  const player = new StepPlayer({
    onRender: (step, i, total) => {
      renderPlane(step); renderTree(step); renderLog(steps, i);
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${i + 1} / ${total}`;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
    },
    onFinish: () => { el.play.textContent = "▶ Reproducir"; if (onDone) { const cb = onDone; onDone = null; cb(); } },
  });

  function focusTitle() { el.titulo.focus({ preventScroll: true }); }
  function readXY() {
    const x = parseInt(el.xInput.value, 10), y = parseInt(el.yInput.value, 10);
    if ([x, y].some((v) => Number.isNaN(v) || v < 0 || v >= SIZE)) {
      el.status.textContent = `X e Y deben estar entre 0 y ${SIZE - 1}.`; return null;
    }
    return { x, y };
  }

  function doInsert(x, y) {
    const r = kdInsertSteps(root, x, y);
    steps = r.steps;
    onDone = () => {
      if (r.result.duplicate) { el.status.textContent = `(${x}, ${y}) ya existe.`; return; }
      root = kdInsert(root, x, y); renderStats(); renderPlane(null); renderTree(null);
    };
    start();
  }
  function doSearch(x, y) { steps = kdSearchSteps(root, x, y).steps; onDone = null; start(); }
  function doDelete(x, y) {
    const r = kdDeleteSteps(root, x, y);
    steps = r.steps;
    onDone = () => {
      if (!r.result.found) { el.status.textContent = `(${x}, ${y}) no está.`; return; }
      root = kdDelete(root, x, y);
      el.status.textContent = `Se eliminó (${x}, ${y}) y el árbol se reorganizó.`;
      renderStats(); renderPlane(null); renderTree(null);
    };
    start();
  }
  function start() { player.load(steps); focusTitle(); player.play(); el.play.textContent = "⏸ Pausa"; }

  function rebuild() {
    root = null; steps = []; onDone = null; player.pause();
    el.status.textContent = "Árbol vacío."; el.counter.textContent = ""; el.log.innerHTML = "";
    renderStats(); renderPlane(null); renderTree(null);
  }

  el.rebuild.addEventListener("click", rebuild);
  el.insert.addEventListener("click", () => { const p = readXY(); if (p) doInsert(p.x, p.y); });
  el.search.addEventListener("click", () => { const p = readXY(); if (p) doSearch(p.x, p.y); });
  el.delete.addEventListener("click", () => { const p = readXY(); if (p) doDelete(p.x, p.y); });
  el.random.addEventListener("click", () => {
    const x = Math.floor(Math.random() * SIZE), y = Math.floor(Math.random() * SIZE);
    el.xInput.value = x; el.yInput.value = y; doInsert(x, y);
  });
  el.play.addEventListener("click", () => {
    if (player.isPlaying()) { player.pause(); el.play.textContent = "▶ Reproducir"; }
    else if (steps.length) { focusTitle(); player.play(); el.play.textContent = "⏸ Pausa"; }
  });
  el.next.addEventListener("click", () => player.next());
  el.prev.addEventListener("click", () => player.prev());
  el.speed.addEventListener("change", () => player.setSpeed(parseInt(el.speed.value, 10)));

  renderStats(); renderPlane(null); renderTree(null);
  return () => player.pause();
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
