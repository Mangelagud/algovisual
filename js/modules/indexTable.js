/**
 * indexTable.js (módulo UI) — Índices para archivos: primario/secundario,
 * denso/disperso, un nivel/multinivel, con cálculo de accesos a disco.
 *
 * El subtema de la cáscara fija niveles (un_nivel/multinivel). Dentro del
 * módulo se elige tipo (primario/secundario) y densidad (denso/disperso).
 */

import { StepPlayer } from "../engine.js";
import {
  buildSparseIndex,
  buildDenseIndex,
  buildSecondaryIndex,
  buildSecondLevel,
  searchSparse,
  searchDense,
  searchMultilevel,
  blocksFor,
  diskStats,
} from "../algorithms/indexTable.js";

export function renderIndexTable(container, ctx = {}) {
  // Niveles: lo fija la cáscara (un_nivel / multinivel).
  let levels = ctx.mode === "multilevel" ? "multinivel" : "un_nivel";
  // Tipo de índice y densidad (controlados dentro del módulo).
  let kind = "primario";   // primario | secundario
  let density = "disperso"; // disperso | denso
  let blockSize = 4;

  let data = [2, 5, 8, 12, 15, 18, 22, 27, 30, 35, 40, 45, 50, 55, 60, 66];
  let index = [];
  let lvl2 = [];

  container.innerHTML = `
    <section class="panel">
      <h2 id="it-titulo" tabindex="-1">Índices para archivos</h2>
      <p id="it-desc"></p>

      <div class="controls">
        <label>Tipo de índice:
          <select class="select" id="kind">
            <option value="primario">Primario (archivo ordenado)</option>
            <option value="secundario">Secundario (archivo no ordenado)</option>
          </select>
        </label>
        <label id="density-label">Densidad:
          <select class="select" id="density">
            <option value="disperso">Disperso (1 por bloque)</option>
            <option value="denso">Denso (1 por registro)</option>
          </select>
        </label>
      </div>

      <div class="controls">
        <label>Tamaño de bloque:
          <input class="input" id="block-input" type="number" min="2" max="100" style="width:80px" value="4" />
        </label>
        <label>Cantidad de datos:
          <input class="input" id="count-input" type="number" min="1" max="5000" style="width:90px" value="16" />
        </label>
        <button class="btn secondary" id="rebuild">Reconstruir</button>
        <button class="btn secondary" id="random-data">Datos aleatorios</button>
      </div>

      <div class="controls">
        <label>Buscar clave:
          <input class="input" id="key-input" type="number" style="width:90px" placeholder="valor" />
        </label>
        <button class="btn" id="search">Buscar</button>
      </div>

      <div class="stat-row">
        <span class="stat">Registros: <strong id="stat-data">0</strong></span>
        <span class="stat">Entradas índice: <strong id="stat-index">0</strong></span>
        <span class="stat">Bloques (datos/índice): <strong id="stat-blocks">—</strong></span>
        <span class="stat">Accesos a disco (última búsqueda): <strong id="stat-acc">—</strong></span>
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
        <h3 style="margin-top:0;">Accesos a disco (peor caso)</h3>
        <div id="info"></div>
      </section>
    </div>
  `;

  const el = {
    titulo: container.querySelector("#it-titulo"),
    desc: container.querySelector("#it-desc"),
    kind: container.querySelector("#kind"),
    density: container.querySelector("#density"),
    densityLabel: container.querySelector("#density-label"),
    blockInput: container.querySelector("#block-input"),
    countInput: container.querySelector("#count-input"),
    rebuild: container.querySelector("#rebuild"),
    randomData: container.querySelector("#random-data"),
    keyInput: container.querySelector("#key-input"),
    search: container.querySelector("#search"),
    statData: container.querySelector("#stat-data"),
    statIndex: container.querySelector("#stat-index"),
    statBlocks: container.querySelector("#stat-blocks"),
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

  // ¿El índice es denso? (secundario siempre es denso; multinivel siempre disperso)
  const isDense = () => kind === "secundario" || (levels === "un_nivel" && density === "denso");

  // Reconstruye los índices según tipo/densidad/niveles.
  function buildAll() {
    if (kind === "secundario") {
      index = buildSecondaryIndex(data);
      lvl2 = [];
    } else if (levels === "multinivel") {
      index = buildSparseIndex(data, blockSize);
      lvl2 = buildSecondLevel(index, blockSize);
    } else if (density === "denso") {
      index = buildDenseIndex(data);
      lvl2 = [];
    } else {
      index = buildSparseIndex(data, blockSize);
      lvl2 = [];
    }
  }

  // --- Compresión de columnas largas ---
  const UMBRAL = 40;
  function visibleRows(total, activeIdx) {
    if (total <= UMBRAL) return Array.from({ length: total }, (_, i) => i);
    const keep = new Set([0, 1, 2, total - 3, total - 2, total - 1]);
    if (Number.isInteger(activeIdx)) for (let d = -2; d <= 2; d++) { const k = activeIdx + d; if (k >= 0 && k < total) keep.add(k); }
    const sorted = [...keep].filter((k) => k >= 0 && k < total).sort((a, b) => a - b);
    const out = []; let prev = -1;
    for (const k of sorted) { if (k > prev + 1) out.push("gap"); out.push(k); prev = k; }
    return out;
  }
  function gapCell() {
    const c = document.createElement("div");
    c.className = "index-cell";
    c.style.cssText = "justify-content:center;border-style:dashed;opacity:0.6;";
    c.innerHTML = `<span class="ic-idx">⋮</span>`;
    return c;
  }

  // --- Render de columnas ---
  function render(step) {
    el.layout.innerHTML = "";
    if (levels === "multinivel" && kind === "primario") {
      el.layout.appendChild(colIndex("Índice 2º nivel", lvl2, "index2", step));
    }
    el.layout.appendChild(colIndex(indexTitle(), index, "index", step));
    el.layout.appendChild(colData(step));
  }

  function indexTitle() {
    if (kind === "secundario") return "Índice secundario (denso)";
    if (levels === "multinivel") return "Índice 1er nivel (disperso)";
    return density === "denso" ? "Índice denso" : "Índice disperso";
  }

  function colIndex(title, arr, area, step) {
    const col = document.createElement("div");
    col.className = "index-col";
    col.innerHTML = `<h4>${title}</h4>`;
    const active = step && step.area === area ? step.idx : null;
    for (const tok of visibleRows(arr.length, active)) {
      if (tok === "gap") { col.appendChild(gapCell()); continue; }
      const i = tok, e = arr[i];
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
    const ordered = kind !== "secundario";
    col.innerHTML = `<h4>Área de datos ${ordered ? "(ordenada)" : "(sin ordenar)"}</h4>`;
    const grid = document.createElement("div");
    grid.className = "index-data";
    const active = step && step.area === "data" ? step.idx : null;
    for (const tok of visibleRows(data.length, active)) {
      if (tok === "gap") { grid.appendChild(gapCell()); continue; }
      const i = tok, v = data[i];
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
    el.statIndex.textContent = index.length + (levels === "multinivel" && kind === "primario" ? ` (+${lvl2.length} en 2º)` : "");
    el.statBlocks.textContent = `${blocksFor(data.length, blockSize)} / ${blocksFor(index.length, blockSize)}`;
    if (acc !== undefined) el.statAcc.textContent = acc;
  }

  function renderInfo() {
    const ds = diskStats({
      n: data.length, blockSize, indexEntries: index.length,
      lvl2Entries: lvl2.length, kind, density, levels,
    });
    el.info.innerHTML = `
      <table class="complexity-table">
        <tr><th>Fase</th><th>Accesos a disco</th></tr>
        ${ds.rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}
      </table>
      <p class="hint">Fórmula (peor caso): <code>${ds.formula}</code>. Cada bloque leído = 1 acceso a disco; la búsqueda en el índice ordenado es binaria.</p>`;
  }

  function renderHeader() {
    const partes = [];
    partes.push(kind === "secundario" ? "índice <strong>secundario</strong> (el archivo no está ordenado por este campo, el índice es <strong>denso</strong> y apunta a la posición real)" : "índice <strong>primario</strong> (el archivo está ordenado por la clave)");
    if (kind === "primario") {
      partes.push(levels === "multinivel" ? "con <strong>dos niveles</strong> de índice disperso" : (density === "denso" ? "con índice <strong>denso</strong> (una entrada por registro)" : "con índice <strong>disperso</strong> (una entrada por bloque)"));
    }
    el.titulo.textContent = "Índices para archivos";
    el.desc.innerHTML = `Buscamos sobre un ${partes.join(", ")}. Se cuentan los <strong>accesos a disco</strong> (bloques leídos).`;
  }

  function renderLog(steps, idx) {
    el.log.innerHTML = steps.map((s, i) => `<div class="log-entry ${i === idx ? "active" : ""}">${i}. ${escapeHtml(s.message)}</div>`).join("");
    const a = el.log.querySelector(".log-entry.active");
    if (a) el.log.scrollTop = a.offsetTop - el.log.offsetTop - el.log.clientHeight / 2;
  }

  // --- Reproductor ---
  let steps = [];
  const player = new StepPlayer({
    onRender: (step, i, total) => {
      render(step); renderLog(steps, i);
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${i + 1} / ${total}`;
      if (typeof step.accesses === "number") el.statAcc.textContent = step.accesses;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
    },
    onFinish: () => { el.play.textContent = "▶ Reproducir"; },
  });

  function focusTitle() { el.titulo.focus({ preventScroll: true }); }

  function doSearch() {
    const t = parseInt(el.keyInput.value, 10);
    if (Number.isNaN(t)) { el.status.textContent = "Ingresa una clave numérica."; return; }
    let res;
    if (kind === "secundario") res = searchDense(data, index, blockSize, t, true);
    else if (levels === "multinivel") res = searchMultilevel(data, index, lvl2, blockSize, t);
    else if (density === "denso") res = searchDense(data, index, blockSize, t, false);
    else res = searchSparse(data, index, blockSize, t);
    steps = res.steps;
    renderStats(res.result.accesses);
    player.load(steps); focusTitle(); player.play(); el.play.textContent = "⏸ Pausa";
  }

  function rebuild() {
    const b = parseInt(el.blockInput.value, 10);
    if (Number.isNaN(b) || b < 2 || b > 100) { el.status.textContent = "El tamaño de bloque debe estar entre 2 y 100."; return; }
    blockSize = b;
    // En secundario, los datos NO deben estar ordenados; si vienen ordenados,
    // los barajamos para ilustrar el caso.
    if (kind === "secundario" && isSorted(data)) data = shuffle(data.slice());
    if (kind === "primario") data = data.slice().sort((a, b) => a - b);
    buildAll();
    steps = []; player.pause(); el.counter.textContent = ""; el.log.innerHTML = "";
    el.status.textContent = `Índices reconstruidos: ${data.length} registros, bloque ${blockSize}.`;
    renderHeader(); renderStats("—"); renderInfo(); render(null);
  }

  function generateData(n) {
    const out = new Array(n);
    let v = Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) { v += 1 + Math.floor(Math.random() * 6); out[i] = v; }
    return out; // creciente (ordenado)
  }
  function isSorted(a) { return a.every((v, i) => i === 0 || a[i - 1] <= v); }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Ajusta la UI al tipo: en secundario y multinivel, la densidad se fuerza.
  function applyKindUi() {
    const primarioUnNivel = kind === "primario" && levels === "un_nivel";
    el.densityLabel.style.display = primarioUnNivel ? "" : "none";
    if (kind === "secundario") density = "denso";
    if (levels === "multinivel") density = "disperso";
  }

  // --- Eventos ---
  el.kind.addEventListener("change", () => { kind = el.kind.value; applyKindUi(); rebuild(); });
  el.density.addEventListener("change", () => { density = el.density.value; rebuild(); });
  el.rebuild.addEventListener("click", rebuild);
  el.randomData.addEventListener("click", () => {
    const n = parseInt(el.countInput.value, 10);
    if (Number.isNaN(n) || n < 1 || n > 5000) { el.status.textContent = "La cantidad de datos debe estar entre 1 y 5000."; return; }
    data = generateData(n);
    rebuild();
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

  // --- Init ---
  applyKindUi();
  buildAll();
  renderHeader(); renderStats("—"); renderInfo(); render(null);
  return () => player.pause();
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
