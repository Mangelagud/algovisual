/**
 * sequentialBinary.js — Módulo de UI para búsqueda secuencial y binaria.
 *
 * Responsabilidades:
 *  - Dibujar el arreglo, los controles y los paneles de teoría.
 *  - Pedir los "pasos" al algoritmo (en algorithms/search.js).
 *  - Usar el StepPlayer para reproducirlos y pintar cada paso.
 */

import { StepPlayer } from "../engine.js";
import { sequentialSearch, binarySearch } from "../algorithms/search.js";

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
        <label>Tamaño del arreglo:
          <input class="input" id="size-input" type="number" min="1" max="30" style="width:90px" value="${array.length}" />
        </label>
        <button class="btn" id="create">Crear arreglo</button>
        <button class="btn secondary" id="random">Aleatorio</button>
      </div>

      <!-- Flujo de llenado: se muestra tras pulsar «Crear arreglo» -->
      <div class="controls" id="fill-row" style="display:none;">
        <span class="hint" id="fill-prompt"></span>
        <input class="input" id="fill-input" type="number" style="width:100px" placeholder="valor" />
        <button class="btn" id="fill-add">Agregar</button>
        <button class="btn secondary" id="fill-cancel">Cancelar</button>
      </div>

      <div class="controls">
        <label>Buscar:
          <input class="input" id="target-input" style="width:80px" value="${target}" />
        </label>
        <button class="btn secondary" id="apply-target">Aplicar</button>
        <button class="btn secondary" id="sort" title="Ordenar el arreglo">Ordenar</button>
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
        <h3 style="margin-top:0;">Registro de pasos</h3>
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
    sizeInput: container.querySelector("#size-input"),
    create: container.querySelector("#create"),
    random: container.querySelector("#random"),
    fillRow: container.querySelector("#fill-row"),
    fillPrompt: container.querySelector("#fill-prompt"),
    fillInput: container.querySelector("#fill-input"),
    fillAdd: container.querySelector("#fill-add"),
    fillCancel: container.querySelector("#fill-cancel"),
    targetInput: container.querySelector("#target-input"),
    applyTarget: container.querySelector("#apply-target"),
    sort: container.querySelector("#sort"),
    viz: container.querySelector("#array-viz"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    reset: container.querySelector("#reset"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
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

  // --- Foco en el arreglo: lo centra en la vista ---
  function focusArray() {
    el.viz.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // --- Flujo de creación del arreglo: tamaño -> datos uno por uno ---
  // Estado del llenado en curso.
  let fill = null; // { size, values: [] }

  function startFill() {
    const size = parseInt(el.sizeInput.value, 10);
    if (Number.isNaN(size) || size < 1 || size > 30) {
      el.status.textContent = "Indica un tamaño válido entre 1 y 30.";
      return;
    }
    fill = { size, values: [] };
    el.fillRow.style.display = "flex";
    el.fillInput.value = "";
    el.fillInput.focus();
    updateFillPrompt();
    // Mostrar el arreglo parcial (vacío) mientras se llena.
    renderPartialFill();
  }

  function updateFillPrompt() {
    el.fillPrompt.textContent = `Ingresa el valor ${fill.values.length + 1} de ${fill.size}:`;
  }

  function addFillValue() {
    if (!fill) return;
    const v = parseInt(el.fillInput.value, 10);
    if (Number.isNaN(v)) {
      el.status.textContent = "Ingresa un número válido.";
      return;
    }
    fill.values.push(v);
    el.fillInput.value = "";
    el.fillInput.focus();
    renderPartialFill();

    if (fill.values.length >= fill.size) {
      // Llenado completo: confirmamos el arreglo.
      array = [...fill.values];
      fill = null;
      el.fillRow.style.display = "none";
      el.status.textContent = `Arreglo creado con ${array.length} elementos.`;
      if (algo === "binary") warnIfUnsorted();
      buildSteps();
    } else {
      updateFillPrompt();
    }
  }

  function cancelFill() {
    fill = null;
    el.fillRow.style.display = "none";
    el.status.textContent = "Creación de arreglo cancelada.";
    buildSteps();
  }

  // Dibuja el arreglo mientras se está llenando (posiciones pendientes vacías).
  function renderPartialFill() {
    el.viz.innerHTML = "";
    for (let i = 0; i < fill.size; i++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      const val = i < fill.values.length ? fill.values[i] : "·";
      const boxStyle =
        i < fill.values.length ? "" : "opacity:0.4;border-style:dashed;";
      cell.innerHTML = `<div class="cell-box" style="${boxStyle}">${val}</div><div class="cell-idx">${i}</div>`;
      el.viz.appendChild(cell);
    }
  }

  function applyTarget() {
    const t = parseInt(el.targetInput.value.trim(), 10);
    if (Number.isNaN(t)) {
      el.status.textContent = "Indica un valor numérico para buscar.";
      return;
    }
    target = t;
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

  el.create.addEventListener("click", startFill);
  el.fillAdd.addEventListener("click", addFillValue);
  el.fillCancel.addEventListener("click", cancelFill);
  el.fillInput.addEventListener("keydown", (e) => e.key === "Enter" && addFillValue());

  el.applyTarget.addEventListener("click", applyTarget);
  el.targetInput.addEventListener("keydown", (e) => e.key === "Enter" && applyTarget());

  el.sort.addEventListener("click", () => {
    array = [...array].sort((a, b) => a - b);
    buildSteps();
  });

  el.random.addEventListener("click", () => {
    const n = 8 + Math.floor(Math.random() * 5);
    const set = new Set();
    while (set.size < n) set.add(Math.floor(Math.random() * 99) + 1);
    array = [...set];
    if (algo === "binary") array.sort((a, b) => a - b);
    el.sizeInput.value = array.length;
    target = array[Math.floor(Math.random() * array.length)];
    el.targetInput.value = target;
    el.status.textContent = `Arreglo aleatorio creado con ${array.length} elementos.`;
    buildSteps();
  });

  el.play.addEventListener("click", () => {
    if (player.isPlaying()) {
      player.pause();
      el.play.textContent = "▶ Reproducir";
    } else {
      focusArray(); // El foco se queda en el arreglo al iniciar la búsqueda.
      player.play();
      el.play.textContent = "⏸ Pausa";
    }
  });
  el.next.addEventListener("click", () => { focusArray(); player.next(); });
  el.prev.addEventListener("click", () => { focusArray(); player.prev(); });
  el.reset.addEventListener("click", () => { focusArray(); player.reset(); });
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
