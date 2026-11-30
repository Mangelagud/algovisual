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
  dstDeleteSteps,
  dstDelete,
  trieInsertSteps,
  trieSearchSteps,
  trieInsert,
  trieDeleteSteps,
  trieDelete,
  countKeys,
  height,
  toBinary,
} from "../algorithms/digitalTrees.js";

export function renderDigitalTrees(container) {
  // --- Estado ---
  // Modo de clave: "letters" (A–Z = 1..26, 5 bits) o "numbers" (0..63, 6 bits).
  // Las letras usan su número 1..26; los números se usan tal cual.
  let kind = "dst"; // "dst" | "trie"
  let mode = "letters"; // "letters" | "numbers"
  let keyBits = 5;
  let root = null;

  const keyMax = () => Math.pow(2, keyBits) - 1;
  // Formatea un código para mostrar: letra si modo letras, número si no.
  const codeToLetter = (code) =>
    mode === "letters" ? String.fromCharCode(64 + code) : String(code);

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
        <label>Tipo de clave:
          <select class="select" id="mode">
            <option value="letters">Letras (A–Z)</option>
            <option value="numbers">Números (0–63)</option>
          </select>
        </label>
        <span class="hint" id="mode-hint"></span>
        <button class="btn secondary" id="rebuild">Reiniciar árbol</button>
      </div>

      <div class="controls">
        <label id="key-label">Letra (A–Z):
          <input class="input" id="key-input" type="text" maxlength="2" style="width:70px; text-transform:uppercase;" placeholder="A" />
        </label>
        <button class="btn" id="insert">Insertar</button>
        <button class="btn secondary" id="search">Buscar</button>
        <button class="btn secondary" id="delete">🗑 Eliminar</button>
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
        <span class="stat">Bits/clave: <strong id="stat-bits">5 (A–Z)</strong></span>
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
    mode: container.querySelector("#mode"),
    modeHint: container.querySelector("#mode-hint"),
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
    const H = height(node);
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
    // Si el paso trae un snapshot (p.ej. animación de colisión del trie),
    // dibujamos ese estado parcial en lugar del árbol real.
    const treeToDraw = (step && step.snapshot) ? step.snapshot : root;
    if (!treeToDraw) {
      el.viz.innerHTML = `<p class="hint" style="padding:1.5rem;text-align:center;">Árbol vacío. Inserta una clave para empezar.</p>`;
      return;
    }
    const { nodes, edges, width, height: h, nodeR } = layout(treeToDraw);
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
          if (step.deleting === n.id) cls += " deleting";
          else if (step.found && step.nodeId === n.id) cls += " found";
          else if (step.nodeId === n.id) cls += " visiting";
          else if (pathSet.has(n.id)) cls += " path";
        }
        const label = internal ? "·" : codeToLetter(n.key);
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
    el.statBits.textContent = mode === "letters" ? `${keyBits} (A–Z)` : `${keyBits} (0–${keyMax()})`;
  }

  // Ajusta bits, etiqueta de entrada y pista según el modo de clave.
  function applyMode() {
    if (mode === "letters") {
      keyBits = 5; // 1..26
      el.keyLabel.childNodes[0].nodeValue = "Letra (A–Z): ";
      el.keyInput.type = "text";
      el.keyInput.maxLength = 2;
      el.keyInput.placeholder = "A";
      el.keyInput.style.textTransform = "uppercase";
      el.modeHint.textContent = "Letras A–Z numeradas 1–26 (5 bits): A=1=00001 … Z=26=11010.";
    } else {
      keyBits = 6; // 0..63
      el.keyLabel.childNodes[0].nodeValue = "Número (0–63): ";
      el.keyInput.type = "number";
      el.keyInput.maxLength = 3;
      el.keyInput.placeholder = "0";
      el.keyInput.style.textTransform = "none";
      el.modeHint.textContent = "Números 0–63 (6 bits): 42=101010.";
    }
    el.keyInput.value = "";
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

  // Resalta el binario de un código según el bit en uso del paso.
  function bitsHtml(code, step) {
    return toBinary(code, keyBits)
      .split("")
      .map((c, i) => {
        if (step && step.bitIndex === i) return `<span class="bit-active">${c}</span>`;
        if (step && typeof step.bitIndex === "number" && i < step.bitIndex)
          return `<span class="bit-used">${c}</span>`;
        return c;
      })
      .join("");
  }

  // Busca un nodo por id en el árbol actual (para mostrar la clave comparada).
  function findNode(node, id) {
    if (!node) return null;
    if (node.id === id) return node;
    return findNode(node.left, id) || findNode(node.right, id);
  }

  // Panel: arriba la clave que se inserta/busca; abajo la clave del nodo con el
  // que se está comparando (su código y binario).
  let currentKey = null;
  function detailFor(step) {
    if (currentKey === null) return "";
    const lab = (c) => (mode === "letters" ? `${codeToLetter(c)} = ${c}` : `${c}`);
    const top = `Clave buscada: <strong>${lab(currentKey)}</strong> → <span class="bit-string">${bitsHtml(currentKey, step)}</span>`;

    let bottom = "";
    const node = step && step.nodeId != null ? findNode(root, step.nodeId) : null;
    if (node && node.key !== null && node.key !== undefined) {
      bottom = `<br>Comparando con: <strong>${lab(node.key)}</strong> → <span class="bit-string">${bitsHtml(node.key, step)}</span>`;
    } else if (node) {
      bottom = `<br>Comparando con: nodo interno (ramifica por bit)`;
    }
    return top + bottom;
  }

  function focusTitle() {
    el.titulo.focus({ preventScroll: true });
  }

  // Lee una LETRA A–Z y devuelve su código 1..26 (o null si no es válida).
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
    // Modo números.
    const n = parseInt(el.keyInput.value, 10);
    if (Number.isNaN(n) || n < 0 || n > keyMax()) {
      el.status.textContent = `Ingresa un número entre 0 y ${keyMax()}.`;
      return null;
    }
    return n;
  }

  // --- Operaciones ---
  function doInsert(key) {
    currentKey = key;
    const r =
      kind === "dst"
        ? dstInsertSteps(root, key, keyBits, codeToLetter)
        : trieInsertSteps(root, key, keyBits, codeToLetter);
    steps = r.steps;
    onDone = () => {
      if (r.result.duplicate) {
        el.status.textContent = `La letra ${codeToLetter(key)} ya está: no se permiten repetidas.`;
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
        ? dstSearchSteps(root, key, keyBits, codeToLetter)
        : trieSearchSteps(root, key, keyBits, codeToLetter);
    steps = r.steps;
    onDone = null;
    startAnimation();
  }

  function doDelete(key) {
    currentKey = key;
    const r =
      kind === "dst"
        ? dstDeleteSteps(root, key, keyBits, codeToLetter)
        : trieDeleteSteps(root, key, keyBits, codeToLetter);
    steps = r.steps;
    onDone = () => {
      if (!r.result.found) {
        el.status.textContent = `La letra ${codeToLetter(key)} no está: nada que eliminar.`;
        return;
      }
      root =
        kind === "dst"
          ? dstDelete(root, key, keyBits)
          : trieDelete(root, key, keyBits);
      el.status.textContent = `Se eliminó ${codeToLetter(key)} y el árbol se reorganizó.`;
      renderStats();
      renderTree(null);
    };
    startAnimation();
  }

  function startAnimation() {
    player.load(steps);
    focusTitle();
    player.play();
    el.play.textContent = "⏸ Pausa";
  }

  function rebuild() {
    kind = [...el.tabs].find((t) => t.classList.contains("active")).dataset.kind;
    root = null;
    steps = [];
    onDone = null;
    currentKey = null;
    player.pause();
    el.detail.textContent = "Árbol reiniciado.";
    el.status.textContent = `Árbol nuevo: ${kind === "dst" ? "DST" : "trie por residuos"}. Claves: letras A–Z (5 bits).`;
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

  el.insert.addEventListener("click", () => {
    const k = readKey();
    if (k !== null) doInsert(k);
  });
  el.search.addEventListener("click", () => {
    const k = readKey();
    if (k !== null) doSearch(k);
  });
  el.delete.addEventListener("click", () => {
    const k = readKey();
    if (k !== null) doDelete(k);
  });
  el.keyInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const k = readKey();
      if (k !== null) doInsert(k);
    }
  });
  el.random.addEventListener("click", () => {
    const k =
      mode === "letters"
        ? 1 + Math.floor(Math.random() * 26) // 1..26 => A..Z
        : Math.floor(Math.random() * (keyMax() + 1)); // 0..keyMax
    el.keyInput.value = codeToLetter(k);
    doInsert(k);
  });

  // Cambiar el tipo de clave: NO se bloquea, pero reinicia el árbol porque el
  // ancho de bits cambia entre letras (5) y números (6).
  el.mode.addEventListener("change", () => {
    mode = el.mode.value;
    applyMode();
    rebuild();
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
  applyMode();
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
