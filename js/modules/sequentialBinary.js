/**
 * sequentialBinary.js — Módulo de UI para búsqueda secuencial y binaria.
 *
 * Responsabilidades:
 *  - Dibujar el arreglo, los controles y los paneles de teoría.
 *  - Pedir los "pasos" al algoritmo (en algorithms/search.js).
 *  - Usar el StepPlayer para reproducirlos y pintar cada paso.
 */

import { StepPlayer } from "../engine.js";
import {
  sequentialSearch,
  binarySearch,
  PSEUDOCODE,
} from "../algorithms/search.js";

export function renderSequentialBinary(container) {
  // Estado del módulo.
  let algo = "sequential";
  let array = [4, 8, 15, 16, 23, 42, 55, 70, 88, 99];
  let target = 42;

  container.innerHTML = `
    <section class="panel">
      <h2>Búsqueda Secuencial y Binaria</h2>
      <p>
        Visualiza cómo cada algoritmo localiza un valor dentro de un arreglo.
        La <strong>secuencial</strong> revisa elemento por elemento; la
        <strong>binaria</strong> descarta la mitad del rango en cada paso,
        pero exige que el arreglo esté <strong>ordenado</strong>.
      </p>

      <div class="tabs">
        <button class="tab active" data-algo="sequential">Secuencial</button>
        <button class="tab" data-algo="binary">Binaria</button>
      </div>

      <div class="controls">
        <label>Arreglo (coma):
          <input class="input" id="arr-input" style="width:260px" value="${array.join(", ")}" />
        </label>
        <label>Buscar:
          <input class="input" id="target-input" style="width:80px" value="${target}" />
        </label>
        <button class="btn secondary" id="apply">Aplicar</button>
        <button class="btn secondary" id="sort" title="Ordenar el arreglo">Ordenar</button>
        <button class="btn secondary" id="random">Aleatorio</button>
      </div>

      <div class="legend">
        <span class="legend-item"><span class="swatch" style="border-color:var(--compare)"></span> Comparando</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--accent-2)"></span> Punto medio</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--found)"></span> Encontrado</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--border);opacity:0.4"></span> Descartado</span>
      </div>

      <div class="array-viz" id="array-viz"></div>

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

      <div class="status-bar" id="status">Pulsa «Reproducir» o «Siguiente» para empezar.</div>
    </section>

    <div class="grid-2">
      <section class="panel">
        <h3 style="margin-top:0;">Pseudocódigo</h3>
        <div class="pseudocode" id="pseudocode"></div>
        <h3>Registro de pasos</h3>
        <div class="log" id="log"></div>
      </section>

      <section class="panel">
        <h3 style="margin-top:0;">Análisis de complejidad</h3>
        <div id="complexity"></div>
      </section>
    </div>
  `;

  // Referencias al DOM.
  const el = {
    tabs: container.querySelectorAll(".tab"),
    arrInput: container.querySelector("#arr-input"),
    targetInput: container.querySelector("#target-input"),
    apply: container.querySelector("#apply"),
    sort: container.querySelector("#sort"),
    random: container.querySelector("#random"),
    viz: container.querySelector("#array-viz"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    reset: container.querySelector("#reset"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
    pseudocode: container.querySelector("#pseudocode"),
    log: container.querySelector("#log"),
    complexity: container.querySelector("#complexity"),
  };

  // --- Renderizado del arreglo para un paso dado ---
  function renderArray(step) {
    el.viz.innerHTML = "";
    const discarded = new Set(step?.discarded || []);
    array.forEach((val, i) => {
      const cell = document.createElement("div");
      cell.className = "cell";
      if (step) {
        if (step.found === i) cell.classList.add("found");
        else if (step.compare === i) cell.classList.add("compare");
        else if (step.mid === i) cell.classList.add("mid");
        else if (discarded.has(i)) cell.classList.add("discarded");
      }
      cell.innerHTML = `<div class="cell-box">${val}</div><div class="cell-idx">${i}</div>`;
      el.viz.appendChild(cell);
    });
  }

  // --- Pseudocódigo con resaltado de línea ---
  function renderPseudocode(highlightLine) {
    const lines = PSEUDOCODE[algo];
    el.pseudocode.innerHTML = lines
      .map(
        (ln, i) =>
          `<div class="line ${i === highlightLine ? "hl" : ""}">${escapeHtml(ln)}</div>`
      )
      .join("");
  }

  // --- Tabla de complejidad según el algoritmo ---
  function renderComplexity() {
    if (algo === "sequential") {
      el.complexity.innerHTML = `
        <p>Recorre el arreglo de principio a fin. No necesita que esté ordenado.</p>
        <table class="complexity-table">
          <tr><th>Caso</th><th>Comparaciones</th><th>Big-O</th></tr>
          <tr><td>Mejor (está al inicio)</td><td>1</td><td><code>O(1)</code></td></tr>
          <tr><td>Promedio</td><td>n/2</td><td><code>O(n)</code></td></tr>
          <tr><td>Peor (al final o ausente)</td><td>n</td><td><code>O(n)</code></td></tr>
        </table>
        <h3>Ventaja / desventaja</h3>
        <p>✔ Funciona con datos desordenados y estructuras enlazadas.<br>
           ✘ Lenta en arreglos grandes.</p>`;
    } else {
      el.complexity.innerHTML = `
        <p>Divide el rango a la mitad en cada paso. <strong>Requiere arreglo ordenado.</strong></p>
        <table class="complexity-table">
          <tr><th>Caso</th><th>Comparaciones</th><th>Big-O</th></tr>
          <tr><td>Mejor (está en el medio)</td><td>1</td><td><code>O(1)</code></td></tr>
          <tr><td>Promedio</td><td>~log₂(n)</td><td><code>O(log n)</code></td></tr>
          <tr><td>Peor (ausente)</td><td>⌊log₂(n)⌋+1</td><td><code>O(log n)</code></td></tr>
        </table>
        <h3>Ventaja / desventaja</h3>
        <p>✔ Muy rápida en arreglos grandes ordenados.<br>
           ✘ Exige orden previo; costoso en estructuras enlazadas.</p>`;
    }
  }

  // --- Log de pasos ---
  function renderLog(steps, currentIndex) {
    el.log.innerHTML = steps
      .map(
        (s, i) =>
          `<div class="log-entry ${i === currentIndex ? "active" : ""}">${i}. ${escapeHtml(s.message)}</div>`
      )
      .join("");
    const active = el.log.querySelector(".log-entry.active");
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  // --- El reproductor ---
  let steps = [];
  const player = new StepPlayer({
    onRender: (step, index, total) => {
      renderArray(step);
      renderPseudocode(step.line);
      renderLog(steps, index);
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${index + 1} / ${total} · Comparaciones: ${step.comparisons}`;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
    },
    onFinish: () => {
      el.play.textContent = "▶ Reproducir";
    },
  });

  function buildSteps() {
    steps =
      algo === "sequential"
        ? sequentialSearch(array, target)
        : binarySearch(array, target);
    player.load(steps);
  }

  // --- Lectura de inputs ---
  function parseArray(text) {
    return text
      .split(/[,\s]+/)
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n));
  }

  function applyInputs() {
    const parsed = parseArray(el.arrInput.value);
    if (parsed.length === 0) {
      el.status.textContent = "El arreglo no es válido. Usa números separados por comas.";
      return;
    }
    array = parsed;
    const t = parseInt(el.targetInput.value.trim(), 10);
    target = Number.isNaN(t) ? array[0] : t;
    el.targetInput.value = target;
    if (algo === "binary") warnIfUnsorted();
    buildSteps();
  }

  function warnIfUnsorted() {
    const sorted = [...array].every((v, i, a) => i === 0 || a[i - 1] <= v);
    if (!sorted) {
      el.status.textContent =
        "⚠ La búsqueda binaria requiere un arreglo ordenado. Pulsa «Ordenar» para corregirlo.";
    }
  }

  // --- Eventos ---
  el.tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      el.tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      algo = tab.dataset.algo;
      renderComplexity();
      if (algo === "binary") warnIfUnsorted();
      buildSteps();
    });
  });

  el.apply.addEventListener("click", applyInputs);
  el.arrInput.addEventListener("keydown", (e) => e.key === "Enter" && applyInputs());
  el.targetInput.addEventListener("keydown", (e) => e.key === "Enter" && applyInputs());

  el.sort.addEventListener("click", () => {
    array = [...array].sort((a, b) => a - b);
    el.arrInput.value = array.join(", ");
    buildSteps();
  });

  el.random.addEventListener("click", () => {
    const n = 8 + Math.floor(Math.random() * 5);
    const set = new Set();
    while (set.size < n) set.add(Math.floor(Math.random() * 99) + 1);
    array = [...set];
    if (algo === "binary") array.sort((a, b) => a - b);
    el.arrInput.value = array.join(", ");
    target = array[Math.floor(Math.random() * array.length)];
    el.targetInput.value = target;
    buildSteps();
  });

  el.play.addEventListener("click", () => {
    if (player.isPlaying()) {
      player.pause();
      el.play.textContent = "▶ Reproducir";
    } else {
      player.play();
      el.play.textContent = "⏸ Pausa";
    }
  });
  el.next.addEventListener("click", () => player.next());
  el.prev.addEventListener("click", () => player.prev());
  el.reset.addEventListener("click", () => player.reset());
  el.speed.addEventListener("change", () => player.setSpeed(parseInt(el.speed.value, 10)));

  // --- Inicialización ---
  renderComplexity();
  buildSteps();

  // Función de limpieza (detiene el temporizador al cambiar de módulo).
  return () => player.pause();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
