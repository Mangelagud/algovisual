/**
 * digitalTrees.js (módulo UI) — Árboles digitales: DST y trie por residuos.
 *
 * Permite elegir la estructura (DST / trie), insertar y buscar claves viendo
 * cómo se desciende por los BITS de la clave, nivel a nivel, con el binario
 * resaltado. Reutiliza el StepPlayer.
 */

import { StepPlayer } from "../engine.js";
import {
  dstInsertSteps,
  dstSearchSteps,
  dstInsert,
  trieInsertSteps,
  trieSearchSteps,
  trieInsert,
  countKeys,
  height,
  toBinary,
} from "../algorithms/digitalTrees.js";

export function renderDigitalTrees(container) {
  // --- Estado ---
  let kind = "dst"; // "dst" | "trie"
  let keyBits = 4; // bits por clave (ancho binario)
  let root = null;

  const keyMax = () => Math.pow(2, keyBits) - 1;

  container.innerHTML = `
    <section class="panel">
      <h2 id="dt-titulo" tabindex="-1">Árboles digitales</h2>
      <p>
        Los <strong>árboles digitales</strong> ramifican según los <strong>bits</strong>
        de la clave (0 = izquierda, 1 = derecha), leídos del bit más significativo
        al menos significativo, un bit por nivel.
      </p>

      <div class="tabs">
        <button class="tab active" data-kind="dst">Árbol de búsqueda digital (DST)</button>
        <button class="tab" data-kind="trie">Trie por residuos</button>
      </div>

      <div class="controls">
        <label>Bits por clave:
          <input class="input" id="bits-input" type="number" min="2" max="8" style="width:70px" value="4" />
        </label>
        <button class="btn secondary" id="rebuild">Reiniciar árbol</button>
      </div>

      <div class="controls">
        <label>Clave:
          <input class="input" id="key-input" type="number" style="width:100px" placeholder="valor" />
        </label>
        <button class="btn" id="insert">Insertar</button>
        <button class="btn secondary" id="search">Buscar</button>
        <button class="btn secondary" id="random">Insertar aleatoria</button>
      </div>

      <div class="hash-detail" id="detail">Elige una estructura e inserta claves.</div>

      <div class="legend">
        <span class="legend-item"><span class="swatch" style="border-color:var(--compare)"></span> Visitando</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--accent)"></span> Camino</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--found)"></span> Encontrado</span>
      </div>

      <div class="stat-row">
        <span class="stat">Claves: <strong id="stat-count">0</strong></span>
        <span class="stat">Altura: <strong id="stat-height">0</strong></span>
        <span class="stat">Bits/clave: <strong id="stat-bits">4</strong></span>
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

    <div class="grid-2">
      <section class="panel">
        <h3 style="margin-top:0;">Registro de pasos</h3>
        <div class="log" id="log"></div>
      </section>
      <section class="panel">
        <h3 style="margin-top:0;">Sobre esta estructura</h3>
        <div id="info"></div>
      </section>
    </div>
  `;

  const el = {
    titulo: container.querySelector("#dt-titulo"),
    tabs: container.querySelectorAll(".tab"),
    bitsInput: container.querySelector("#bits-input"),
    rebuild: container.querySelector("#rebuild"),
    keyInput: container.querySelector("#key-input"),
    insert: container.querySelector("#insert"),
    search: container.querySelector("#search"),
    random: container.querySelector("#random"),
    detail: container.querySelector("#detail"),
    viz: container.querySelector("#tree-viz"),
    statCount: container.querySelector("#stat-count"),
    statHeight: container.querySelector("#stat-height"),
    statBits: container.querySelector("#stat-bits"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
    log: container.querySelector("#log"),
    info: container.querySelector("#info"),
  };

  // --- Layout del árbol: asigna posición (x,y) a cada nodo ---
  // Usamos posición por nivel; x según recorrido in-order para separar ramas.
  function layout(node) {
    const nodes = [];
    const edges = [];
    let xCounter = 0;
    const H = height(root);
    const levelH = 70;
    const nodeR = 20;

    function walk(n, depth, parent, dirLabel) {
      if (!n) return;
      walk(n.left, depth + 1, n, "0");
      const x = xCounter++ * 56 + 40;
      const y = depth * levelH + 40;
      n._x = x;
      n._y = y;
      nodes.push(n);
      if (parent) edges.push({ from: parent, to: n, label: dirLabel });
      walk(n.right, depth + 1, n, "1");
    }
    walk(node, 0, null, null);
    const width = Math.max(xCounter * 56 + 40, 300);
    const heightPx = H * levelH + 60;
    return { nodes, edges, width, height: heightPx, nodeR };
  }

  // --- Render del árbol en SVG para un paso dado ---
  function renderTree(step) {
    if (!root) {
      el.viz.innerHTML = `<p class="hint" style="padding:1.5rem;text-align:center;">Árbol vacío. Inserta una clave para empezar.</p>`;
      return;
    }
    const { nodes, edges, width, height: h, nodeR } = layout(root);
    const pathSet = new Set(step && step.path ? step.path : []);
    const svgEdges = edges
      .map((e) => {
        const midX = (e.from._x + e.to._x) / 2;
        const midY = (e.from._y + e.to._y) / 2;
        return `<line class="tree-edge" x1="${e.from._x}" y1="${e.from._y}" x2="${e.to._x}" y2="${e.to._y}" />
          <text class="tree-edge-label" x="${midX}" y="${midY - 4}">${e.label}</text>`;
      })
      .join("");

    const svgNodes = nodes
      .map((n) => {
        const internal = n.key === null || n.key === undefined;
        let cls = "tree-node" + (internal ? " internal" : "");
        if (step) {
          if (step.found && step.nodeId === n.id) cls += " found";
          else if (step.nodeId === n.id) cls += " visiting";
          else if (pathSet.has(n.id)) cls += " path";
        }
        const label = internal ? "·" : n.key;
        return `<g class="${cls}">
          <circle cx="${n._x}" cy="${n._y}" r="${nodeR}" />
          <text x="${n._x}" y="${n._y}">${label}</text>
        </g>`;
      })
      .join("");

    el.viz.innerHTML = `<svg width="${width}" height="${h}" viewBox="0 0 ${width} ${h}">${svgEdges}${svgNodes}</svg>`;
  }

  function renderStats() {
    el.statCount.textContent = countKeys(root);
    el.statHeight.textContent = height(root);
    el.statBits.textContent = keyBits;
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

  function renderInfo() {
    if (kind === "dst") {
      el.info.innerHTML = `
        <p><strong>Árbol de búsqueda digital (DST):</strong> cada nodo almacena una
        clave. Al insertar/buscar se compara con el nodo actual; si no coincide,
        se baja por el bit del nivel (0 = izq, 1 = der).</p>
        <table class="complexity-table">
          <tr><th>Operación</th><th>Promedio</th><th>Peor caso</th></tr>
          <tr><td>Búsqueda / inserción</td><td><code>O(log n)</code></td><td><code>O(b)</code></td></tr>
        </table>
        <p class="hint">b = nº de bits de la clave. La altura está acotada por b.</p>`;
    } else {
      el.info.innerHTML = `
        <p><strong>Trie por residuos (radix binario):</strong> las claves viven solo
        en las hojas; los nodos internos (·) solo ramifican por bits. Las
        colisiones de prefijo crean internos hasta que los bits difieren.</p>
        <table class="complexity-table">
          <tr><th>Operación</th><th>Promedio</th><th>Peor caso</th></tr>
          <tr><td>Búsqueda / inserción</td><td><code>O(log n)</code></td><td><code>O(b)</code></td></tr>
        </table>
        <p class="hint">No compara claves completas en los internos, solo bits;
        el camino depende del prefijo binario.</p>`;
    }
  }

  // --- Reproductor ---
  let steps = [];
  let onDone = null;

  const player = new StepPlayer({
    onRender: (step, index, total) => {
      renderTree(step);
      renderLog(steps, index);
      el.detail.innerHTML = detailFor(step);
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${index + 1} / ${total}`;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
    },
    onFinish: () => {
      el.play.textContent = "▶ Reproducir";
      if (onDone) {
        const cb = onDone;
        onDone = null;
        cb();
      }
    },
  });

  // Muestra el binario de la clave actual con el bit en uso resaltado.
  let currentKey = null;
  function detailFor(step) {
    if (currentKey === null) return "";
    const bin = toBinary(currentKey, keyBits);
    const bits = bin
      .split("")
      .map((c, i) => {
        if (step && step.bitIndex === i) return `<span class="bit-active">${c}</span>`;
        if (step && typeof step.bitIndex === "number" && i < step.bitIndex)
          return `<span class="bit-used">${c}</span>`;
        return c;
      })
      .join("");
    return `Clave ${currentKey} en binario (${keyBits} bits): <span class="bit-string">${bits}</span>`;
  }

  function focusTitle() {
    el.titulo.focus({ preventScroll: true });
  }

  function readKey() {
    const k = parseInt(el.keyInput.value, 10);
    if (Number.isNaN(k) || k < 0) {
      el.status.textContent = "Ingresa una clave entera no negativa.";
      return null;
    }
    if (k > keyMax()) {
      el.status.textContent = `La clave no cabe en ${keyBits} bits (máximo ${keyMax()}).`;
      return null;
    }
    return k;
  }

  // --- Operaciones ---
  function doInsert(key) {
    currentKey = key;
    const r =
      kind === "dst"
        ? dstInsertSteps(root, key, keyBits)
        : trieInsertSteps(root, key, keyBits);
    steps = r.steps;
    onDone = () => {
      if (r.result.duplicate) {
        el.status.textContent = `La clave ${key} ya está: no se permiten repetidas.`;
        return;
      }
      root =
        kind === "dst"
          ? dstInsert(root, key, keyBits)
          : trieInsert(root, key, keyBits);
      renderStats();
      renderTree(null);
    };
    startAnimation();
  }

  function doSearch(key) {
    currentKey = key;
    const r =
      kind === "dst"
        ? dstSearchSteps(root, key, keyBits)
        : trieSearchSteps(root, key, keyBits);
    steps = r.steps;
    onDone = null;
    startAnimation();
  }

  function startAnimation() {
    player.load(steps);
    focusTitle();
    player.play();
    el.play.textContent = "⏸ Pausa";
  }

  function rebuild() {
    const b = parseInt(el.bitsInput.value, 10);
    if (Number.isNaN(b) || b < 2 || b > 8) {
      el.status.textContent = "Los bits por clave deben estar entre 2 y 8.";
      return;
    }
    keyBits = b;
    kind = [...el.tabs].find((t) => t.classList.contains("active")).dataset.kind;
    root = null;
    steps = [];
    onDone = null;
    currentKey = null;
    player.pause();
    el.detail.textContent = "Árbol reiniciado.";
    el.status.textContent = `Árbol nuevo: ${kind === "dst" ? "DST" : "trie por residuos"}, ${keyBits} bits por clave (0 a ${keyMax()}).`;
    el.log.innerHTML = "";
    el.counter.textContent = "";
    renderStats();
    renderInfo();
    renderTree(null);
  }

  // --- Eventos ---
  el.tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      el.tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      rebuild();
    });
  });
  el.rebuild.addEventListener("click", rebuild);
  el.bitsInput.addEventListener("change", rebuild);

  el.insert.addEventListener("click", () => {
    const k = readKey();
    if (k !== null) doInsert(k);
  });
  el.search.addEventListener("click", () => {
    const k = readKey();
    if (k !== null) doSearch(k);
  });
  el.keyInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const k = readKey();
      if (k !== null) doInsert(k);
    }
  });
  el.random.addEventListener("click", () => {
    const k = Math.floor(Math.random() * (keyMax() + 1));
    el.keyInput.value = k;
    doInsert(k);
  });

  el.play.addEventListener("click", () => {
    if (player.isPlaying()) {
      player.pause();
      el.play.textContent = "▶ Reproducir";
    } else if (steps.length) {
      focusTitle();
      player.play();
      el.play.textContent = "⏸ Pausa";
    }
  });
  el.next.addEventListener("click", () => player.next());
  el.prev.addEventListener("click", () => player.prev());
  el.speed.addEventListener("change", () => player.setSpeed(parseInt(el.speed.value, 10)));

  // --- Inicialización ---
  renderInfo();
  renderStats();
  renderTree(null);

  return () => player.pause();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
