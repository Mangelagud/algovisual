/**
 * huffman.js (módulo UI) — Construcción animada del árbol de Huffman.
 * Entrada por texto (se calculan frecuencias) o frecuencias editables.
 */

import { StepPlayer } from "../engine.js";
import {
  frequenciesOf,
  buildSteps,
  computeCodes,
  stats,
  showSymbol,
} from "../algorithms/huffman.js";

export function renderHuffman(container) {
  let freqs = frequenciesOf("abracadabra");
  let result = null; // { steps, root, codes }

  container.innerHTML = `
    <section class="panel">
      <h2 id="huff-titulo" tabindex="-1">Árbol de Huffman</h2>
      <p>
        Huffman construye un <strong>código de longitud variable</strong>: los
        símbolos más frecuentes reciben códigos más cortos. Se parte de una hoja
        por símbolo y se <strong>fusionan los dos de menor frecuencia</strong>
        repetidamente hasta formar un único árbol (0 = izquierda, 1 = derecha).
      </p>

      <div class="controls">
        <label>Texto:
          <input class="input" id="text-input" style="width:280px" value="abracadabra" />
        </label>
        <button class="btn" id="build">Construir desde texto</button>
      </div>
      <p class="hint">O edita las frecuencias directamente abajo y pulsa «Reconstruir».</p>

      <div class="controls" id="freq-row"></div>
      <div class="controls">
        <button class="btn secondary" id="rebuild">Reconstruir con estas frecuencias</button>
        <button class="btn secondary" id="add-sym">+ Símbolo</button>
      </div>

      <div class="stat-row" id="stats"></div>

      <div class="tree-viz" id="forest"></div>

      <div class="controls">
        <button class="btn" id="play">▶ Reproducir</button>
        <button class="btn secondary" id="prev">⏮ Anterior</button>
        <button class="btn secondary" id="next">Siguiente ⏭</button>
        <button class="btn secondary" id="reset">↺ Reiniciar</button>
        <label>Velocidad:
          <select class="select" id="speed">
            <option value="1200">Lenta</option>
            <option value="700" selected>Normal</option>
            <option value="300">Rápida</option>
          </select>
        </label>
        <span class="hint" id="step-counter"></span>
      </div>

      <div class="status-bar" id="status">Construye el árbol desde un texto o unas frecuencias.</div>
    </section>

    <div class="grid-2">
      <section class="panel">
        <h3 style="margin-top:0;">Registro de pasos</h3>
        <div class="log" id="log"></div>
      </section>
      <section class="panel">
        <h3 style="margin-top:0;">Tabla de códigos</h3>
        <div id="codes"></div>
      </section>
    </div>
  `;

  const el = {
    titulo: container.querySelector("#huff-titulo"),
    textInput: container.querySelector("#text-input"),
    build: container.querySelector("#build"),
    freqRow: container.querySelector("#freq-row"),
    rebuild: container.querySelector("#rebuild"),
    addSym: container.querySelector("#add-sym"),
    stats: container.querySelector("#stats"),
    forest: container.querySelector("#forest"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    reset: container.querySelector("#reset"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
    log: container.querySelector("#log"),
    codes: container.querySelector("#codes"),
  };

  // --- Editor de frecuencias ---
  function renderFreqEditor() {
    el.freqRow.innerHTML = "";
    freqs.forEach((f, i) => {
      const wrap = document.createElement("span");
      wrap.style.cssText = "display:inline-flex;gap:0.2rem;align-items:center;";
      wrap.innerHTML = `
        <input class="input" data-sym="${i}" maxlength="1" style="width:40px;text-align:center" value="${escapeAttr(f.symbol)}" />
        <input class="input" data-freq="${i}" type="number" min="1" style="width:56px" value="${f.freq}" />`;
      el.freqRow.appendChild(wrap);
    });
  }

  function readFreqEditor() {
    const syms = el.freqRow.querySelectorAll("[data-sym]");
    const frs = el.freqRow.querySelectorAll("[data-freq]");
    const out = [];
    const seen = new Set();
    for (let i = 0; i < syms.length; i++) {
      const s = syms[i].value;
      const fr = parseInt(frs[i].value, 10);
      if (!s || Number.isNaN(fr) || fr < 1) continue;
      if (seen.has(s)) continue; // ignora símbolos repetidos
      seen.add(s);
      out.push({ symbol: s, freq: fr });
    }
    return out;
  }

  // --- Layout del bosque (varios árboles lado a lado) ---
  function layoutTree(root, offsetX) {
    const nodes = [], edges = [];
    let x = offsetX;
    const levelH = 58;
    // Post-orden: posicionamos AMBOS hijos antes de centrar al padre. Las hojas
    // consumen una columna; los internos se centran sobre sus hijos.
    (function assign(n, depth) {
      if (!n) return;
      n._y = depth * levelH + 30;
      if (!n.left && !n.right) {
        n._x = x;
        x += 52;
        return;
      }
      assign(n.left, depth + 1);
      assign(n.right, depth + 1);
      const kids = [n.left, n.right].filter(Boolean);
      n._x = kids.reduce((s, k) => s + k._x, 0) / kids.length;
    })(root, 0);
    (function collect(n, parent, lbl) {
      if (!n) return;
      nodes.push(n);
      if (parent) edges.push({ from: parent, to: n, label: lbl });
      collect(n.left, n, "0");
      collect(n.right, n, "1");
    })(root, null, null);
    return { nodes, edges, nextX: x };
  }

  function height(n) { return !n ? 0 : 1 + Math.max(height(n.left), height(n.right)); }

  function renderForest(step) {
    if (!step || !step.forest || step.forest.length === 0) {
      el.forest.innerHTML = `<p class="hint" style="padding:1.5rem;text-align:center;">Sin datos. Construye el árbol.</p>`;
      return;
    }
    const picked = new Set(step.pickedIds || []);
    const levelH = 58, nodeR = 18;
    let allNodes = [], allEdges = [], x = 20, maxH = 0;
    for (const tree of step.forest) {
      const { nodes, edges, nextX } = layoutTree(tree, x);
      allNodes = allNodes.concat(nodes);
      allEdges = allEdges.concat(edges);
      x = nextX + 24; // separación entre árboles del bosque
      maxH = Math.max(maxH, height(tree));
    }
    const w = Math.max(x, 320), h = maxH * levelH + 50;
    const svgE = allEdges.map((e) =>
      `<line class="tree-edge" x1="${e.from._x}" y1="${e.from._y}" x2="${e.to._x}" y2="${e.to._y}" />
       <text class="tree-edge-label" x="${(e.from._x + e.to._x) / 2 + 4}" y="${(e.from._y + e.to._y) / 2}">${e.label}</text>`
    ).join("");
    const svgN = allNodes.map((n) => {
      const isLeaf = n.symbol !== null && n.symbol !== undefined;
      let cls = "tree-node" + (isLeaf ? " huff-leaf" : " internal");
      if (step.mergedId === n.id) cls += " merged";
      else if (picked.has(n.id)) cls += " picked";
      const text = isLeaf ? `${showSymbol(n.symbol)}:${n.freq}` : n.freq;
      return `<g class="${cls}"><circle cx="${n._x}" cy="${n._y}" r="${nodeR}" /><text x="${n._x}" y="${n._y}">${text}</text></g>`;
    }).join("");
    el.forest.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svgE}${svgN}</svg>`;
  }

  function renderStats() {
    if (!result || !result.root) { el.stats.innerHTML = ""; return; }
    const st = stats(freqs, result.codes);
    el.stats.innerHTML = `
      <span class="stat">Símbolos: <strong>${st.distinct}</strong></span>
      <span class="stat">Caracteres totales: <strong>${st.total}</strong></span>
      <span class="stat">Código fijo: <strong>${st.fixedTotal} bits</strong> (${st.fixedBits}/símbolo)</span>
      <span class="stat">Huffman: <strong>${st.huffmanTotal} bits</strong></span>
      <span class="stat">Ahorro: <strong>${st.saving}%</strong></span>`;
  }

  function renderCodes() {
    if (!result || !result.root) { el.codes.innerHTML = `<p class="hint">Aún no hay códigos.</p>`; return; }
    const rows = freqs
      .map((f) => ({ ...f, code: result.codes[f.symbol] || "" }))
      .sort((a, b) => a.code.length - b.code.length || (a.symbol < b.symbol ? -1 : 1));
    el.codes.innerHTML = `
      <table class="codes-table">
        <tr><th>Símbolo</th><th>Frecuencia</th><th>Código</th><th>Bits</th></tr>
        ${rows.map((r) => `<tr><td>${showSymbol(r.symbol)}</td><td>${r.freq}</td><td class="code">${r.code}</td><td>${r.code.length}</td></tr>`).join("")}
      </table>`;
  }

  function renderLog(steps, idx) {
    el.log.innerHTML = steps.map((s, i) => `<div class="log-entry ${i === idx ? "active" : ""}">${i}. ${escapeHtml(s.message)}</div>`).join("");
    const a = el.log.querySelector(".log-entry.active");
    if (a) el.log.scrollTop = a.offsetTop - el.log.offsetTop - el.log.clientHeight / 2;
  }

  let steps = [];
  const player = new StepPlayer({
    onRender: (step, i, total) => {
      renderForest(step);
      renderLog(steps, i);
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${i + 1} / ${total}`;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
    },
    onFinish: () => { el.play.textContent = "▶ Reproducir"; },
  });

  function focusTitle() { el.titulo.focus({ preventScroll: true }); }

  function build() {
    if (freqs.length === 0) { el.status.textContent = "No hay símbolos para construir."; return; }
    result = buildSteps(freqs);
    steps = result.steps;
    renderStats();
    renderCodes();
    player.load(steps);
    focusTitle();
    player.play();
    el.play.textContent = "⏸ Pausa";
  }

  // --- Eventos ---
  el.build.addEventListener("click", () => {
    freqs = frequenciesOf(el.textInput.value || "");
    renderFreqEditor();
    build();
  });
  el.rebuild.addEventListener("click", () => {
    const f = readFreqEditor();
    if (f.length === 0) { el.status.textContent = "Define al menos un símbolo con frecuencia ≥ 1."; return; }
    freqs = f;
    build();
  });
  el.addSym.addEventListener("click", () => {
    freqs = readFreqEditor();
    freqs.push({ symbol: "", freq: 1 });
    renderFreqEditor();
  });
  el.play.addEventListener("click", () => {
    if (player.isPlaying()) { player.pause(); el.play.textContent = "▶ Reproducir"; }
    else if (steps.length) { focusTitle(); player.play(); el.play.textContent = "⏸ Pausa"; }
  });
  el.next.addEventListener("click", () => player.next());
  el.prev.addEventListener("click", () => player.prev());
  el.reset.addEventListener("click", () => player.reset());
  el.speed.addEventListener("change", () => player.setSpeed(parseInt(el.speed.value, 10)));

  // --- Init ---
  renderFreqEditor();
  build();

  return () => player.pause();
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttr(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
