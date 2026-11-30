/**
 * indexTable.js (módulo UI) — Tablas de índices: simple (disperso) y multinivel.
 */

import { StepPlayer } from "../engine.js";
import {
  buildSparseIndex,
  buildSecondLevel,
  searchSimple,
  searchMultilevel,
} from "../algorithms/indexTable.js";

export function renderIndexTable(container, ctx = {}) {
  // El modo lo decide la cáscara según el subtema (un_nivel -> simple,
  // multinivel -> multilevel). Si no viene, por defecto "simple".
  let mode = ctx.mode === "multilevel" ? "multilevel" : "simple";
  let blockSize = 4;
  let data = defaultData();
  let index = buildSparseIndex(data, blockSize);
  let lvl2 = buildSecondLevel(index, blockSize);

  function defaultData() {
    // 16 claves ordenadas.
    return [2, 5, 8, 12, 15, 18, 22, 27, 30, 35, 40, 45, 50, 55, 60, 66];
  }

  container.innerHTML = `
    <section class="panel">
      <h2 id="it-titulo" tabindex="-1">Tablas de índices</h2>
      <p id="it-desc"></p>

      <div class="controls">
        <label>Tamaño de bloque:
          <input class="input" id="block-input" type="number" min="2" max="100" style="width:80px" value="4" />
        </label>
        <label>Cantidad de datos:
          <input class="input" id="count-input" type="number" min="1" max="5000" style="width:90px" value="16" />
        </label>
        <button class="btn secondary" id="rebuild">Reconstruir índices</button>
        <button class="btn secondary" id="random-data">Datos aleatorios</button>
      </div>

      <div class="controls">
        <label>Buscar clave:
          <input class="input" id="key-input" type="number" style="width:90px" placeholder="valor" />
        </label>
        <button class="btn" id="search">Buscar</button>
      </div>

      <div class="stat-row">
        <span class="stat">Datos: <strong id="stat-data">0</strong></span>
        <span class="stat">Entradas índice: <strong id="stat-index">0</strong></span>
        <span class="stat">Accesos última búsqueda: <strong id="stat-acc">—</strong></span>
      </div>

      <div class="index-layout" id="layout"></div>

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

      <div class="status-bar" id="status">Elige una clave y pulsa Buscar.</div>
    </section>

    <div class="grid-2">
      <section class="panel">
        <h3 style="margin-top:0;">Registro de pasos</h3>
        <div class="log" id="log"></div>
      </section>
      <section class="panel">
        <h3 style="margin-top:0;">Accesos y complejidad</h3>
        <div id="info"></div>
      </section>
    </div>
  `;

  const el = {
    titulo: container.querySelector("#it-titulo"),
    desc: container.querySelector("#it-desc"),
    blockInput: container.querySelector("#block-input"),
    countInput: container.querySelector("#count-input"),
    rebuild: container.querySelector("#rebuild"),
    randomData: container.querySelector("#random-data"),
    keyInput: container.querySelector("#key-input"),
    search: container.querySelector("#search"),
    statData: container.querySelector("#stat-data"),
    statIndex: container.querySelector("#stat-index"),
    statAcc: container.querySelector("#stat-acc"),
    layout: container.querySelector("#layout"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
    log: container.querySelector("#log"),
    info: container.querySelector("#info"),
  };

  // --- Render de las columnas (índice2 / índice1 / datos) ---
  function render(step) {
    el.layout.innerHTML = "";

    if (mode === "multilevel") {
      el.layout.appendChild(colIndex("Índice 2º nivel", lvl2, "index2", step));
    }
    el.layout.appendChild(colIndex("Índice 1er nivel", index, "index", step));
    el.layout.appendChild(colData(step));
  }

  const UMBRAL = 40; // si una columna tiene más de esto, se comprime

  // Devuelve los índices a dibujar (con "gap" donde se omite), mostrando las
  // primeras, las últimas y el entorno del índice activo del paso.
  function visibleRows(total, activeIdx) {
    if (total <= UMBRAL) return Array.from({ length: total }, (_, i) => i);
    const keep = new Set([0, 1, 2, total - 3, total - 2, total - 1]);
    if (Number.isInteger(activeIdx)) {
      for (let d = -2; d <= 2; d++) {
        const k = activeIdx + d;
        if (k >= 0 && k < total) keep.add(k);
      }
    }
    const sorted = [...keep].filter((k) => k >= 0 && k < total).sort((a, b) => a - b);
    const out = [];
    let prev = -1;
    for (const k of sorted) {
      if (k > prev + 1) out.push("gap");
      out.push(k);
      prev = k;
    }
    return out;
  }

  function gapCell() {
    const cell = document.createElement("div");
    cell.className = "index-cell";
    cell.style.cssText = "justify-content:center;border-style:dashed;opacity:0.6;";
    cell.innerHTML = `<span class="ic-idx">⋮</span>`;
    return cell;
  }

  function colIndex(title, arr, area, step) {
    const col = document.createElement("div");
    col.className = "index-col";
    col.innerHTML = `<h4>${title}</h4>`;
    const active = step && step.area === area ? step.idx : null;
    for (const tok of visibleRows(arr.length, active)) {
      if (tok === "gap") { col.appendChild(gapCell()); continue; }
      const i = tok;
      const e = arr[i];
      const cell = document.createElement("div");
      cell.className = "index-cell";
      if (step && step.area === area) {
        if (step.found && step.idx === i) cell.classList.add("found");
        else if (step.idx === i) cell.classList.add("probe");
      }
      cell.innerHTML = `<span class="ic-idx">[${i}]</span><span class="ic-key">${e.key}</span><span class="ic-ptr">→ ${e.pos}</span>`;
      col.appendChild(cell);
    }
    return col;
  }

  function colData(step) {
    const col = document.createElement("div");
    col.className = "index-col";
    col.innerHTML = `<h4>Área de datos</h4>`;
    const grid = document.createElement("div");
    grid.className = "index-data";
    const active = step && step.area === "data" ? step.idx : null;
    for (const tok of visibleRows(data.length, active)) {
      if (tok === "gap") { grid.appendChild(gapCell()); continue; }
      const i = tok;
      const v = data[i];
      const cell = document.createElement("div");
      cell.className = "index-cell";
      if (step && step.area === "data") {
        if (step.found && step.idx === i) cell.classList.add("found");
        else if (step.idx === i) cell.classList.add("probe");
      }
      cell.innerHTML = `<span class="ic-idx">[${i}]</span><span class="ic-key">${v}</span>`;
      grid.appendChild(cell);
    }
    col.appendChild(grid);
    return col;
  }

  function renderStats(acc) {
    el.statData.textContent = data.length;
    el.statIndex.textContent = index.length + (mode === "multilevel" ? ` (+${lvl2.length} en 2º)` : "");
    if (acc !== undefined) el.statAcc.textContent = acc;
  }

  function renderInfo() {
    const n = data.length, m = index.length;
    if (mode === "simple") {
      el.info.innerHTML = `
        <p>Índice disperso: una entrada por bloque de ${blockSize}. La búsqueda
        recorre el índice (${m} entradas) y luego el bloque (≤ ${blockSize} datos).</p>
        <table class="complexity-table">
          <tr><th>Fase</th><th>Accesos (peor)</th></tr>
          <tr><td>Recorrer índice</td><td>${m}</td></tr>
          <tr><td>Recorrer bloque</td><td>${blockSize}</td></tr>
          <tr><td><strong>Total aprox.</strong></td><td><code>O(n/b + b)</code></td></tr>
        </table>`;
    } else {
      el.info.innerHTML = `
        <p>Índice multinivel: el 2º nivel (${lvl2.length} entradas) acota el bloque
        del 1er nivel (${m} entradas), que acota el bloque de datos.</p>
        <table class="complexity-table">
          <tr><th>Fase</th><th>Accesos (peor)</th></tr>
          <tr><td>Índice 2º nivel</td><td>${lvl2.length}</td></tr>
          <tr><td>Bloque índice 1º</td><td>${blockSize}</td></tr>
          <tr><td>Bloque de datos</td><td>${blockSize}</td></tr>
          <tr><td><strong>Total aprox.</strong></td><td><code>O(log_b n)</code> por niveles</td></tr>
        </table>`;
    }
  }

  let steps = [];
  const player = new StepPlayer({
    onRender: (step, i, total) => {
      render(step);
      renderLog(steps, i);
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${i + 1} / ${total}`;
      if (typeof step.accesses === "number") el.statAcc.textContent = step.accesses;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
    },
    onFinish: () => { el.play.textContent = "▶ Reproducir"; },
  });

  function renderLog(steps, idx) {
    el.log.innerHTML = steps
      .map((s, i) => `<div class="log-entry ${i === idx ? "active" : ""}">${i}. ${escapeHtml(s.message)}</div>`)
      .join("");
    const active = el.log.querySelector(".log-entry.active");
    if (active) el.log.scrollTop = active.offsetTop - el.log.offsetTop - el.log.clientHeight / 2;
  }

  function focusTitle() { el.titulo.focus({ preventScroll: true }); }

  function doSearch() {
    const t = parseInt(el.keyInput.value, 10);
    if (Number.isNaN(t)) { el.status.textContent = "Ingresa una clave numérica."; return; }
    const res = mode === "simple"
      ? searchSimple(data, index, blockSize, t)
      : searchMultilevel(data, index, lvl2, blockSize, t);
    steps = res.steps;
    renderStats(res.result.accesses);
    player.load(steps);
    focusTitle();
    player.play();
    el.play.textContent = "⏸ Pausa";
  }

  function rebuildIndices() {
    const b = parseInt(el.blockInput.value, 10);
    if (Number.isNaN(b) || b < 2 || b > 100) { el.status.textContent = "El tamaño de bloque debe estar entre 2 y 100."; return; }
    blockSize = b;
    index = buildSparseIndex(data, blockSize);
    lvl2 = buildSecondLevel(index, blockSize);
    steps = [];
    player.pause();
    el.counter.textContent = ""; el.log.innerHTML = "";
    el.status.textContent = `Índices reconstruidos: ${data.length} datos, bloque ${blockSize}.`;
    renderStats("—"); renderInfo(); render(null);
  }

  // Genera `n` claves ordenadas crecientes (eficiente para N grande).
  function generateData(n) {
    const out = new Array(n);
    let v = Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      v += 1 + Math.floor(Math.random() * 6); // paso 1..6, siempre creciente
      out[i] = v;
    }
    return out;
  }

  // --- Eventos ---
  // (El modo simple/multinivel lo fija la cáscara según el subtema; el módulo
  // ya no tiene pestañas internas propias.)
  el.rebuild.addEventListener("click", rebuildIndices);
  el.randomData.addEventListener("click", () => {
    const n = parseInt(el.countInput.value, 10);
    if (Number.isNaN(n) || n < 1 || n > 5000) { el.status.textContent = "La cantidad de datos debe estar entre 1 y 5000."; return; }
    data = generateData(n);
    rebuildIndices();
  });
  el.search.addEventListener("click", doSearch);
  el.keyInput.addEventListener("keydown", (e) => { if (e.key === "Enter") doSearch(); });
  el.play.addEventListener("click", () => {
    if (player.isPlaying()) { player.pause(); el.play.textContent = "▶ Reproducir"; }
    else if (steps.length) { focusTitle(); player.play(); el.play.textContent = "⏸ Pausa"; }
  });
  el.next.addEventListener("click", () => player.next());
  el.prev.addEventListener("click", () => player.prev());
  el.speed.addEventListener("change", () => player.setSpeed(parseInt(el.speed.value, 10)));

  // Título y descripción según el modo (fijado por la cáscara).
  function renderHeader() {
    if (mode === "multilevel") {
      el.titulo.textContent = "Tablas de índices — Multinivel";
      el.desc.innerHTML = `Un índice de <strong>2º nivel</strong> acota el bloque del índice
        de 1er nivel, que a su vez acota el bloque de datos. Reduce los accesos cuando el
        índice de primer nivel es grande.`;
    } else {
      el.titulo.textContent = "Tablas de índices — Un nivel";
      el.desc.innerHTML = `Los datos están ordenados en un <strong>área de datos</strong>. Una
        <strong>tabla índice</strong> disperso (una entrada por bloque) localiza el bloque y
        luego se busca dentro de él.`;
    }
  }

  // --- Init ---
  renderHeader();
  renderStats("—"); renderInfo(); render(null);
  return () => player.pause();
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
