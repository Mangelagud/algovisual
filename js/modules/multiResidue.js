/**
 * multiResidue.js (módulo UI) — Trie R-ario (búsqueda por residuos múltiple).
 * Cada nodo ramifica por un grupo de r bits (2^r hijos). r = 2 por defecto.
 */

import { StepPlayer } from "../engine.js";
import {
  insertSteps,
  searchSteps,
  deleteSteps,
  insert,
  remove,
  countKeys,
  height,
  toBinary,
  digitBits,
} from "../algorithms/multiResidue.js";

export function renderMultiResidue(container) {
  const r = 2; // bits por nivel → 4 hijos
  const radix = 1 << r;
  let mode = "numbers"; // "numbers" (0..63, 6 bits) | "letters" (A–Z=1..26, 6 bits)
  const keyBits = 6; // ancho fijo (6 bits => 3 niveles de 2 bits). Letras 1..26 caben.
  let root = null;

  const keyMax = () => Math.pow(2, keyBits) - 1;
  // Muestra un valor según el modo (número tal cual, o letra A–Z si 1..26).
  const show = (k) =>
    mode === "letters" && k >= 1 && k <= 26 ? String.fromCharCode(64 + k) : String(k);

  container.innerHTML = `
    <section class="panel">
      <h2 id="mr-titulo" tabindex="-1">Búsqueda por residuos múltiple</h2>
      <p>
        Variante del trie que ramifica por <strong>grupos de ${r} bits</strong>
        (residuos): cada nodo tiene <strong>${radix} hijos</strong>. La clave se
        lee en grupos de ${r} bits del más significativo al menos significativo;
        cada grupo (0 a ${radix - 1}) indica a qué hijo descender.
      </p>

      <div class="controls">
        <label>Tipo de clave:
          <select class="select" id="mode">
            <option value="numbers">Números (0–${keyMax()})</option>
            <option value="letters">Letras (A–Z)</option>
          </select>
        </label>
        <span class="hint">Ejemplo: 42 = ${toBinary(42, keyBits)} → residuos ${toBinary(42, keyBits).match(/.{1,2}/g).join(" ")}.</span>
        <button class="btn secondary" id="rebuild">Reiniciar árbol</button>
      </div>

      <div class="controls">
        <label id="key-label">Clave (0–${keyMax()}):
          <input class="input" id="key-input" type="number" min="0" max="${keyMax()}" style="width:90px" placeholder="valor" />
        </label>
        <button class="btn" id="insert">Insertar</button>
        <button class="btn secondary" id="search">Buscar</button>
        <button class="btn secondary" id="delete">🗑 Eliminar</button>
        <button class="btn secondary" id="random">Insertar aleatoria</button>
      </div>

      <div class="hash-detail" id="detail">Inserta claves para construir el trie 4-ario.</div>

      <div class="legend">
        <span class="legend-item"><span class="swatch" style="border-color:var(--compare)"></span> Visitando</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--accent)"></span> Camino</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--found)"></span> Encontrado</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--bad)"></span> Eliminando</span>
      </div>

      <div class="stat-row">
        <span class="stat">Claves: <strong id="stat-count">0</strong></span>
        <span class="stat">Altura: <strong id="stat-height">0</strong></span>
        <span class="stat">Hijos/nodo: <strong>${radix}</strong></span>
      </div>

      <div class="tree-viz" id="tree-viz"></div>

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

      <div class="status-bar" id="status">Listo.</div>
    </section>

    <section class="panel">
      <h3 style="margin-top:0;">Registro de pasos</h3>
      <div class="log" id="log"></div>
    </section>
  `;

  const el = {
    titulo: container.querySelector("#mr-titulo"),
    mode: container.querySelector("#mode"),
    keyLabel: container.querySelector("#key-label"),
    rebuild: container.querySelector("#rebuild"),
    keyInput: container.querySelector("#key-input"),
    insert: container.querySelector("#insert"),
    search: container.querySelector("#search"),
    delete: container.querySelector("#delete"),
    random: container.querySelector("#random"),
    detail: container.querySelector("#detail"),
    viz: container.querySelector("#tree-viz"),
    statCount: container.querySelector("#stat-count"),
    statHeight: container.querySelector("#stat-height"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
    log: container.querySelector("#log"),
  };

  // Layout R-ario: asigna x a las hojas en recorrido y centra los padres.
  function layout(node) {
    const nodes = [];
    const edges = [];
    let x = 0;
    const levelH = 72;
    const nodeR = 18;
    // Primer paso: asignar x a hojas en recorrido; luego centrar padres.
    (function assign(n, depth) {
      if (!n) return;
      const kids = n.children.map((c, i) => [c, i]).filter(([c]) => c);
      if (kids.length === 0) {
        n._x = x++ * 52 + 30;
      } else {
        kids.forEach(([c]) => assign(c, depth + 1));
        n._x = (kids[0][0]._x + kids[kids.length - 1][0]._x) / 2;
      }
      n._y = depth * levelH + 36;
    })(node, 0);
    // recolectar nodos y aristas
    (function collect(n, parent, label) {
      if (!n) return;
      nodes.push(n);
      if (parent) edges.push({ from: parent, to: n, label });
      n.children.forEach((c, i) => collect(c, n, String(i)));
    })(node, null, null);
    const width = Math.max(x * 52 + 30, 320);
    const heightPx = height(node) * levelH + 50;
    return { nodes, edges, width, height: heightPx, nodeR };
  }

  function renderTree(step) {
    const tree = step && step.snapshot ? step.snapshot : root;
    if (!tree) {
      el.viz.innerHTML = `<p class="hint" style="padding:1.5rem;text-align:center;">Árbol vacío. Inserta una clave para empezar.</p>`;
      return;
    }
    const { nodes, edges, width, height: h, nodeR } = layout(tree);
    const pathSet = new Set(step && step.path ? step.path : []);
    const svgEdges = edges
      .map((e) => {
        const mx = (e.from._x + e.to._x) / 2;
        const my = (e.from._y + e.to._y) / 2;
        return `<line class="tree-edge" x1="${e.from._x}" y1="${e.from._y}" x2="${e.to._x}" y2="${e.to._y}" />
          <text class="tree-edge-label" x="${mx}" y="${my - 3}">${digitBits(parseInt(e.label, 10), r)}</text>`;
      })
      .join("");
    const svgNodes = nodes
      .map((n) => {
        const internal = n.key === null || n.key === undefined;
        let cls = "tree-node" + (internal ? " internal" : "");
        if (step) {
          if (step.deleting === n.id) cls += " deleting";
          else if (step.found && step.nodeId === n.id) cls += " found";
          else if (step.nodeId === n.id) cls += " visiting";
          else if (pathSet.has(n.id)) cls += " path";
        }
        const label = internal ? "·" : codeToLabel(n.key);
        return `<g class="${cls}"><circle cx="${n._x}" cy="${n._y}" r="${nodeR}" /><text x="${n._x}" y="${n._y}">${label}</text></g>`;
      })
      .join("");
    el.viz.innerHTML = `<svg width="${width}" height="${h}" viewBox="0 0 ${width} ${h}">${svgEdges}${svgNodes}</svg>`;
  }

  // Muestra la clave según el modo (número o letra A–Z).
  function codeToLabel(k) {
    return show(k);
  }

  function renderStats() {
    el.statCount.textContent = countKeys(root);
    el.statHeight.textContent = height(root);
  }

  function renderLog(steps, currentIndex) {
    el.log.innerHTML = steps
      .map(
        (s, i) =>
          `<div class="log-entry ${i === currentIndex ? "active" : ""}">${i}. ${escapeHtml(s.message)}</div>`
      )
      .join("");
    const active = el.log.querySelector(".log-entry.active");
    if (active) {
      const log = el.log;
      log.scrollTop = active.offsetTop - log.offsetTop - log.clientHeight / 2;
    }
  }

  let steps = [];
  let onDone = null;
  const player = new StepPlayer({
    onRender: (step, index, total) => {
      renderTree(step);
      renderLog(steps, index);
      el.detail.textContent = step.message;
      el.counter.textContent = `Paso ${index + 1} / ${total}`;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
    },
    onFinish: () => {
      el.play.textContent = "▶ Reproducir";
      if (onDone) { const cb = onDone; onDone = null; cb(); }
    },
  });

  function focusTitle() { el.titulo.focus({ preventScroll: true }); }

  function readKey() {
    if (mode === "letters") {
      const raw = (el.keyInput.value || "").trim().toUpperCase();
      if (!/^[A-Z]$/.test(raw)) {
        el.status.textContent = "Ingresa una sola letra de la A a la Z.";
        return null;
      }
      el.keyInput.value = raw;
      return raw.charCodeAt(0) - 64; // A=1 … Z=26
    }
    const k = parseInt(el.keyInput.value, 10);
    if (Number.isNaN(k) || k < 0 || k > keyMax()) {
      el.status.textContent = `Ingresa una clave entre 0 y ${keyMax()}.`;
      return null;
    }
    return k;
  }

  // Ajusta la etiqueta/entrada según el modo (no reinicia: ancho de bits común).
  function applyMode() {
    if (mode === "letters") {
      el.keyLabel.childNodes[0].nodeValue = "Letra (A–Z): ";
      el.keyInput.type = "text";
      el.keyInput.maxLength = 2;
      el.keyInput.placeholder = "A";
      el.keyInput.style.textTransform = "uppercase";
    } else {
      el.keyLabel.childNodes[0].nodeValue = `Clave (0–${keyMax()}): `;
      el.keyInput.type = "number";
      el.keyInput.placeholder = "valor";
      el.keyInput.style.textTransform = "none";
    }
    el.keyInput.value = "";
  }

  function doInsert(key) {
    const res = insertSteps(root, key, keyBits, r);
    steps = res.steps;
    onDone = () => {
      if (res.result.duplicate) { el.status.textContent = `La clave ${key} ya está.`; return; }
      root = insert(root, key, keyBits, r);
      renderStats(); renderTree(null);
    };
    start();
  }
  function doSearch(key) {
    steps = searchSteps(root, key, keyBits, r).steps;
    onDone = null; start();
  }
  function doDelete(key) {
    const res = deleteSteps(root, key, keyBits, r);
    steps = res.steps;
    onDone = () => {
      if (!res.result.found) { el.status.textContent = `${key} no está: nada que eliminar.`; return; }
      root = remove(root, key, keyBits, r);
      el.status.textContent = `Se eliminó ${key}.`;
      renderStats(); renderTree(null);
    };
    start();
  }
  function start() {
    player.load(steps); focusTitle(); player.play(); el.play.textContent = "⏸ Pausa";
  }

  function rebuild() {
    root = null; steps = []; onDone = null; player.pause();
    el.detail.textContent = "Árbol reiniciado.";
    el.status.textContent = "Árbol nuevo (trie 4-ario, r = 2).";
    el.log.innerHTML = ""; el.counter.textContent = "";
    renderStats(); renderTree(null);
  }

  el.rebuild.addEventListener("click", rebuild);
  el.insert.addEventListener("click", () => { const k = readKey(); if (k !== null) doInsert(k); });
  el.search.addEventListener("click", () => { const k = readKey(); if (k !== null) doSearch(k); });
  el.delete.addEventListener("click", () => { const k = readKey(); if (k !== null) doDelete(k); });
  el.keyInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { const k = readKey(); if (k !== null) doInsert(k); } });
  el.random.addEventListener("click", () => {
    const k = mode === "letters" ? 1 + Math.floor(Math.random() * 26) : Math.floor(Math.random() * (keyMax() + 1));
    el.keyInput.value = show(k);
    doInsert(k);
  });
  el.mode.addEventListener("change", () => {
    // El ancho de bits es común (6), así que cambiar de modo NO reinicia:
    // solo cambia la interpretación/visualización. Pero para evitar mezclar
    // letras y números en el mismo árbol, reiniciamos al cambiar.
    mode = el.mode.value;
    applyMode();
    rebuild();
  });
  el.play.addEventListener("click", () => {
    if (player.isPlaying()) { player.pause(); el.play.textContent = "▶ Reproducir"; }
    else if (steps.length) { focusTitle(); player.play(); el.play.textContent = "⏸ Pausa"; }
  });
  el.next.addEventListener("click", () => player.next());
  el.prev.addEventListener("click", () => player.prev());
  el.speed.addEventListener("change", () => player.setSpeed(parseInt(el.speed.value, 10)));

  applyMode();
  renderStats(); renderTree(null);
  return () => player.pause();
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
