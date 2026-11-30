/**
 * grid.js (módulo UI) — Método de la rejilla para puntos 2D.
 * El plano [0,16)² se divide en celdas de lado `cellSize`. Cada punto cae en su
 * celda; insertar/buscar se reduce a calcular la celda y revisar su contenido.
 */

import { StepPlayer } from "../engine.js";
import {
  SIZE,
  cellOf,
  gridDim,
  gridInsertSteps,
  gridSearchSteps,
} from "../algorithms/spatial.js";

export function renderGrid(container) {
  let cellSize = 4; // lado de celda -> 4x4 celdas en un plano 16x16
  let grid = {}; // "cx,cy" -> [{x,y}]
  const PX = 28; // píxeles por unidad del plano
  const PAD = 24; // margen para ejes

  container.innerHTML = `
    <section class="panel">
      <h2 id="grid-titulo" tabindex="-1">Método de la rejilla</h2>
      <p>
        El plano se divide en una <strong>cuadrícula</strong> de celdas. Cada punto
        (x, y) cae en la celda [⌊x/${cellSize}⌋, ⌊y/${cellSize}⌋]. Para buscar un
        punto solo hay que revisar <strong>su celda</strong>, no todo el plano.
      </p>

      <div class="controls">
        <label>Lado de celda:
          <select class="select" id="cell-size">
            <option value="2">2 (8×8 celdas)</option>
            <option value="4" selected>4 (4×4 celdas)</option>
            <option value="8">8 (2×2 celdas)</option>
          </select>
        </label>
        <button class="btn secondary" id="rebuild">Vaciar plano</button>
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
      </div>

      <div class="stat-row">
        <span class="stat">Puntos: <strong id="stat-count">0</strong></span>
        <span class="stat">Celdas: <strong id="stat-cells">—</strong></span>
      </div>

      <div class="plane-viz" id="plane"></div>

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

      <div class="status-bar" id="status">Inserta puntos (x, y) en el plano.</div>
    </section>

    <section class="panel">
      <h3 style="margin-top:0;">Registro de pasos</h3>
      <div class="log" id="log"></div>
    </section>
  `;

  const el = {
    titulo: container.querySelector("#grid-titulo"),
    cellSize: container.querySelector("#cell-size"),
    rebuild: container.querySelector("#rebuild"),
    random: container.querySelector("#random"),
    xInput: container.querySelector("#x-input"),
    yInput: container.querySelector("#y-input"),
    insert: container.querySelector("#insert"),
    search: container.querySelector("#search"),
    statCount: container.querySelector("#stat-count"),
    statCells: container.querySelector("#stat-cells"),
    plane: container.querySelector("#plane"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
    log: container.querySelector("#log"),
  };

  // Convierte coords del plano a píxeles SVG (y invertida: 0 abajo).
  const sx = (x) => PAD + x * PX;
  const sy = (y) => PAD + (SIZE - 1 - y) * PX;

  function renderPlane(step) {
    const w = PAD * 2 + SIZE * PX;
    const h = PAD * 2 + SIZE * PX;
    const dim = gridDim(cellSize);
    let svg = "";

    // Líneas de la cuadrícula (cada cellSize).
    for (let c = 0; c <= dim; c++) {
      const px = PAD + c * cellSize * PX;
      const py = PAD + c * cellSize * PX;
      svg += `<line class="grid-line" x1="${px}" y1="${PAD}" x2="${px}" y2="${PAD + SIZE * PX}" />`;
      svg += `<line class="grid-line" x1="${PAD}" y1="${py}" x2="${PAD + SIZE * PX}" y2="${py}" />`;
    }

    // Celda activa / encontrada del paso.
    if (step && step.cell) {
      const { cx, cy } = step.cell;
      const rx = PAD + cx * cellSize * PX;
      const ry = PAD + (dim - 1 - cy) * cellSize * PX;
      const side = cellSize * PX;
      const cls = step.found ? "grid-cell-found" : "grid-cell-active";
      svg += `<rect class="${cls}" x="${rx}" y="${ry}" width="${side}" height="${side}" />`;
    }

    // Etiquetas de ejes (cada celda).
    for (let c = 0; c < dim; c++) {
      const vx = c * cellSize;
      svg += `<text class="axis-label" x="${sx(vx) + 2}" y="${PAD + SIZE * PX + 14}">${vx}</text>`;
      svg += `<text class="axis-label" x="4" y="${sy(vx) + 3}">${vx}</text>`;
    }

    // Puntos.
    for (const key in grid) {
      for (const p of grid[key]) {
        let cls = "pt";
        if (step && step.found && step.point && p.x === step.point.x && p.y === step.point.y) cls += " found";
        else if (step && step.probePoint && p.x === step.probePoint.x && p.y === step.probePoint.y) cls += " query";
        svg += `<circle class="${cls}" cx="${sx(p.x)}" cy="${sy(p.y)}" r="6" />`;
        svg += `<text class="pt-label" x="${sx(p.x)}" y="${sy(p.y) - 9}">${p.x},${p.y}</text>`;
      }
    }

    // Punto de consulta (si aún no está colocado), en amarillo.
    if (step && step.point && !(step.found)) {
      svg += `<circle class="pt query" cx="${sx(step.point.x)}" cy="${sy(step.point.y)}" r="6" />`;
    }

    el.plane.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svg}</svg>`;
  }

  function renderStats() {
    let count = 0;
    for (const k in grid) count += grid[k].length;
    el.statCount.textContent = count;
    const d = gridDim(cellSize);
    el.statCells.textContent = `${d}×${d}`;
  }

  function renderLog(steps, idx) {
    el.log.innerHTML = steps
      .map((s, i) => `<div class="log-entry ${i === idx ? "active" : ""}">${i}. ${escapeHtml(s.message)}</div>`)
      .join("");
    const a = el.log.querySelector(".log-entry.active");
    if (a) el.log.scrollTop = a.offsetTop - el.log.offsetTop - el.log.clientHeight / 2;
  }

  let steps = [];
  let onDone = null;
  const player = new StepPlayer({
    onRender: (step, i, total) => {
      renderPlane(step);
      renderLog(steps, i);
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${i + 1} / ${total}`;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
    },
    onFinish: () => { el.play.textContent = "▶ Reproducir"; if (onDone) { const cb = onDone; onDone = null; cb(); } },
  });

  function focusTitle() { el.titulo.focus({ preventScroll: true }); }

  function readXY() {
    const x = parseInt(el.xInput.value, 10);
    const y = parseInt(el.yInput.value, 10);
    if ([x, y].some((v) => Number.isNaN(v) || v < 0 || v >= SIZE)) {
      el.status.textContent = `X e Y deben estar entre 0 y ${SIZE - 1}.`;
      return null;
    }
    return { x, y };
  }

  function doInsert(x, y) {
    const r = gridInsertSteps(grid, x, y, cellSize);
    steps = r.steps;
    onDone = () => {
      if (r.result.duplicate) { el.status.textContent = `(${x}, ${y}) ya existe.`; return; }
      (grid[r.result.key] = grid[r.result.key] || []).push({ x, y });
      renderStats(); renderPlane(null);
    };
    start();
  }
  function doSearch(x, y) {
    steps = gridSearchSteps(grid, x, y, cellSize).steps;
    onDone = null; start();
  }
  function start() { player.load(steps); focusTitle(); player.play(); el.play.textContent = "⏸ Pausa"; }

  function rebuild() {
    cellSize = parseInt(el.cellSize.value, 10);
    grid = {}; steps = []; onDone = null; player.pause();
    el.status.textContent = `Plano vacío. Celdas de lado ${cellSize}.`;
    el.counter.textContent = ""; el.log.innerHTML = "";
    renderStats(); renderPlane(null);
  }

  el.cellSize.addEventListener("change", rebuild);
  el.rebuild.addEventListener("click", rebuild);
  el.insert.addEventListener("click", () => { const p = readXY(); if (p) doInsert(p.x, p.y); });
  el.search.addEventListener("click", () => { const p = readXY(); if (p) doSearch(p.x, p.y); });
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

  renderStats(); renderPlane(null);
  return () => player.pause();
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
