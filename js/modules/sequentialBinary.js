/**
 * sequentialBinary.js — Módulo de UI para búsqueda secuencial y binaria.
 *
 * Responsabilidades:
 *  - Dibujar el arreglo, los controles y los paneles de teoría.
 *  - Pedir los "pasos" al algoritmo (en algorithms/search.js).
 *  - Usar el StepPlayer para reproducirlos y pintar cada paso.
 *
 * Modelo de datos:
 *  - `array` tiene tamaño fijo (`size`). Las posiciones aún no llenadas valen
 *    `null` (huecos). Se puede buscar aunque el arreglo esté a medio llenar:
 *    los algoritmos omiten los huecos.
 *
 * Arreglos grandes (> UMBRAL): para no saturar la pantalla, solo se dibujan la
 *  primera casilla, la última, las que tienen valor y la casilla activa del
 *  paso; el resto se colapsa en una celda "…".
 */

import { StepPlayer } from "../engine.js";
import { sequentialSearch, binarySearch } from "../algorithms/search.js";

const UMBRAL_COMPRESION = 30;

export function renderSequentialBinary(container) {
  // --- Estado del módulo ---
  let algo = "sequential";
  let size = 0; // tamaño declarado del arreglo
  let array = []; // valores; null = hueco
  let target = "";

  container.innerHTML = `
    <section class="panel">
      <h2 id="modulo-titulo" tabindex="-1">Búsqueda Secuencial y Binaria</h2>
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
          <input class="input" id="size-input" type="number" min="1" max="1000" style="width:90px" placeholder="n" />
        </label>
        <button class="btn" id="create">Crear arreglo</button>
        <button class="btn secondary" id="random">Aleatorio</button>
        <button class="btn secondary" id="clear">Vaciar</button>
      </div>

      <!-- Flujo de llenado: se muestra tras pulsar «Crear arreglo» -->
      <div class="controls" id="fill-row" style="display:none;">
        <span class="hint" id="fill-prompt"></span>
        <input class="input" id="fill-input" type="number" style="width:100px" placeholder="valor" />
        <button class="btn" id="fill-add">Agregar</button>
        <button class="btn secondary" id="fill-finish" title="Dejar el resto vacío">Terminar</button>
        <button class="btn secondary" id="fill-cancel">Cancelar</button>
      </div>

      <div class="controls">
        <label>Buscar:
          <input class="input" id="target-input" type="number" style="width:90px" placeholder="valor" />
        </label>
        <button class="btn" id="play">▶ Buscar</button>
        <button class="btn secondary" id="delete" title="Busca el valor y lo elimina al encontrarlo">🗑 Eliminar</button>
        <button class="btn secondary" id="sort" title="Ordenar el arreglo">Ordenar</button>
      </div>

      <div class="legend">
        <span class="legend-item"><span class="swatch" style="border-color:var(--compare)"></span> Comparando</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--accent-2)"></span> Punto medio</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--found)"></span> Encontrado</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--border);opacity:0.4"></span> Descartado / vacío</span>
      </div>

      <div class="array-viz" id="array-viz"></div>

      <div class="controls">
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

      <div class="status-bar" id="status">Crea un arreglo (indica el tamaño) y luego busca un valor.</div>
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

  // --- Referencias al DOM ---
  const el = {
    titulo: container.querySelector("#modulo-titulo"),
    tabs: container.querySelectorAll(".tab"),
    sizeInput: container.querySelector("#size-input"),
    create: container.querySelector("#create"),
    random: container.querySelector("#random"),
    clear: container.querySelector("#clear"),
    fillRow: container.querySelector("#fill-row"),
    fillPrompt: container.querySelector("#fill-prompt"),
    fillInput: container.querySelector("#fill-input"),
    fillAdd: container.querySelector("#fill-add"),
    fillFinish: container.querySelector("#fill-finish"),
    fillCancel: container.querySelector("#fill-cancel"),
    targetInput: container.querySelector("#target-input"),
    delete: container.querySelector("#delete"),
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

  const isEmpty = (v) => v === null || v === undefined;

  // --- Decide qué índices se dibujan (compresión para arreglos grandes) ---
  // Devuelve una lista de "tokens": número (índice a dibujar) o "gap" (…).
  function visibleTokens(step) {
    const n = array.length;
    if (n <= UMBRAL_COMPRESION) {
      return array.map((_, i) => i);
    }
    // Índices que SIEMPRE se muestran: primera, última, las llenas y la activa.
    const keep = new Set([0, n - 1]);
    array.forEach((v, i) => {
      if (!isEmpty(v)) keep.add(i);
    });
    if (step) {
      [step.compare, step.mid, step.found, step.lo, step.hi].forEach((idx) => {
        if (Number.isInteger(idx) && idx >= 0 && idx < n) keep.add(idx);
      });
    }
    // Construir la lista intercalando "gap" donde hay saltos.
    const sorted = [...keep].sort((a, b) => a - b);
    const tokens = [];
    let prev = -1;
    for (const idx of sorted) {
      if (idx > prev + 1) tokens.push("gap");
      tokens.push(idx);
      prev = idx;
    }
    return tokens;
  }

  // --- Construye una celda del arreglo ---
  function makeCell(i, step) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.index = i;
    const val = array[i];
    const empty = isEmpty(val);

    if (step) {
      const discarded = new Set(step.discarded || []);
      if (step.found === i) cell.classList.add("found");
      else if (step.compare === i) cell.classList.add("compare");
      else if (step.mid === i) cell.classList.add("mid");
      else if (discarded.has(i)) cell.classList.add("discarded");
    }

    const boxStyle = empty ? "opacity:0.4;border-style:dashed;" : "";
    const shown = empty ? "·" : val;
    cell.innerHTML = `<div class="cell-box" style="${boxStyle}">${shown}</div><div class="cell-idx">${i}</div>`;
    return cell;
  }

  function makeGapCell() {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.innerHTML = `<div class="cell-box" style="border:none;background:none;">…</div><div class="cell-idx">&nbsp;</div>`;
    return cell;
  }

  // --- Renderizado del arreglo para un paso dado ---
  function renderArray(step) {
    el.viz.innerHTML = "";
    if (array.length === 0) {
      el.viz.innerHTML = `<p class="hint" style="padding:1rem;">El arreglo está vacío. Indica un tamaño y pulsa «Crear arreglo».</p>`;
      return;
    }
    for (const tok of visibleTokens(step)) {
      el.viz.appendChild(tok === "gap" ? makeGapCell() : makeCell(tok, step));
    }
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
    // Hacemos scroll SOLO dentro del propio log (no de la página),
    // para que el foco de la página no se mueva del título.
    if (active) {
      const log = el.log;
      log.scrollTop = active.offsetTop - log.offsetTop - log.clientHeight / 2;
    }
  }

  // --- El reproductor ---
  let steps = [];
  let pendingDeleteIndex = null; // si no es null, al terminar se borra ese índice

  const player = new StepPlayer({
    onRender: (step, index, total) => {
      renderArray(step);
      renderLog(steps, index);
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${index + 1} / ${total} · Comparaciones: ${step.comparisons}`;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Buscar";
    },
    onFinish: () => {
      el.play.textContent = "▶ Buscar";
      // Si era una operación de eliminar y se encontró el dato, lo borramos.
      if (pendingDeleteIndex !== null) {
        const idx = pendingDeleteIndex;
        pendingDeleteIndex = null;
        animateDelete(idx);
      }
    },
  });

  function buildSteps() {
    steps =
      algo === "sequential"
        ? sequentialSearch(array, numericTarget())
        : binarySearch(array, numericTarget());
    player.load(steps);
  }

  function numericTarget() {
    const t = parseInt(String(target).trim(), 10);
    return Number.isNaN(t) ? null : t;
  }

  // --- Mantener el foco en el título (no en el arreglo ni el log) ---
  function focusTitle() {
    el.titulo.focus({ preventScroll: true });
  }

  // --- Flujo de creación del arreglo: tamaño -> datos uno por uno ---
  let fill = null; // { size }

  function startFill() {
    const n = parseInt(el.sizeInput.value, 10);
    if (Number.isNaN(n) || n < 1) {
      el.status.textContent = "Indica un tamaño válido (mayor o igual a 1).";
      return;
    }
    size = n;
    array = new Array(n).fill(null); // arreglo vacío del tamaño pedido
    fill = { size: n };
    el.fillRow.style.display = "flex";
    el.fillInput.value = "";
    el.fillInput.focus();
    updateFillPrompt();
    buildSteps();
  }

  function nextEmptyIndex() {
    return array.findIndex((v) => isEmpty(v));
  }

  function updateFillPrompt() {
    const idx = nextEmptyIndex();
    const llenas = array.filter((v) => !isEmpty(v)).length;
    el.fillPrompt.textContent =
      idx === -1
        ? `Arreglo lleno (${size}/${size}).`
        : `Ingresa el valor para la posición ${idx} (${llenas}/${size} llenas):`;
  }

  function addFillValue() {
    if (!fill) return;
    const idx = nextEmptyIndex();
    if (idx === -1) {
      finishFill();
      return;
    }
    const v = parseInt(el.fillInput.value, 10);
    if (Number.isNaN(v)) {
      el.status.textContent = "Ingresa un número válido.";
      return;
    }
    array[idx] = v;
    el.fillInput.value = "";
    el.fillInput.focus();

    if (nextEmptyIndex() === -1) {
      finishFill();
    } else {
      updateFillPrompt();
      if (algo === "binary") warnIfUnsorted();
      buildSteps();
    }
  }

  // Terminar el llenado dejando el resto de posiciones vacías.
  function finishFill() {
    fill = null;
    el.fillRow.style.display = "none";
    const llenas = array.filter((v) => !isEmpty(v)).length;
    el.status.textContent = `Arreglo listo: ${llenas}/${size} posiciones con valor. Puedes buscar aunque haya huecos.`;
    if (algo === "binary") warnIfUnsorted();
    buildSteps();
  }

  function cancelFill() {
    fill = null;
    el.fillRow.style.display = "none";
    el.status.textContent = "Creación de arreglo cancelada.";
    buildSteps();
  }

  // --- Eliminar: busca el valor y, al encontrarlo, lo borra con animación ---
  function startDelete() {
    const t = numericTarget();
    if (t === null) {
      el.status.textContent = "Escribe el valor que quieres eliminar en «Buscar».";
      return;
    }
    if (array.length === 0) {
      el.status.textContent = "No hay arreglo. Crea uno primero.";
      return;
    }
    // Recalculamos los pasos para el objetivo actual.
    buildSteps();
    const result = steps[steps.length - 1].found;
    pendingDeleteIndex = result; // null si no está (no se borra nada)
    focusTitle();
    player.reset();
    player.play();
    el.play.textContent = "⏸ Pausa";
    if (result === null) {
      el.status.textContent = `El valor ${t} no está en el arreglo, no hay nada que eliminar.`;
    }
  }

  // Anima el borrado de una celda y luego la deja vacía (null).
  function animateDelete(index) {
    // Buscar la celda visible correspondiente.
    const cell = el.viz.querySelector(`.cell[data-index="${index}"]`);
    const doRemove = () => {
      array[index] = null; // queda como hueco
      el.status.textContent = `Valor en la posición ${index} eliminado. Ahora esa casilla está vacía.`;
      buildSteps();
    };
    if (!cell) {
      doRemove();
      return;
    }
    const box = cell.querySelector(".cell-box");
    box.style.transition = "all 0.5s ease";
    box.style.background = "rgba(255,92,108,0.3)";
    box.style.borderColor = "var(--bad)";
    box.style.transform = "scale(1.15)";
    setTimeout(() => {
      box.style.transform = "scale(0)";
      box.style.opacity = "0";
    }, 250);
    setTimeout(doRemove, 750);
  }

  function warnIfUnsorted() {
    const vals = array.filter((v) => !isEmpty(v));
    const sorted = vals.every((v, i) => i === 0 || vals[i - 1] <= v);
    if (!sorted) {
      el.status.textContent =
        "⚠ La búsqueda binaria requiere valores ordenados. Pulsa «Ordenar» para corregirlo.";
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
  el.fillFinish.addEventListener("click", finishFill);
  el.fillCancel.addEventListener("click", cancelFill);
  el.fillInput.addEventListener("keydown", (e) => e.key === "Enter" && addFillValue());

  el.targetInput.addEventListener("input", () => {
    target = el.targetInput.value;
    buildSteps();
  });

  el.sort.addEventListener("click", () => {
    // Ordenamos solo los valores reales y los reubicamos al inicio;
    // los huecos quedan al final.
    const vals = array.filter((v) => !isEmpty(v)).sort((a, b) => a - b);
    array = vals.concat(new Array(array.length - vals.length).fill(null));
    buildSteps();
  });

  el.random.addEventListener("click", () => {
    const n = parseInt(el.sizeInput.value, 10);
    const count = Number.isNaN(n) || n < 1 ? 10 : n;
    const set = new Set();
    while (set.size < count) set.add(Math.floor(Math.random() * 99) + 1);
    array = [...set];
    size = array.length;
    if (algo === "binary") array.sort((a, b) => a - b);
    el.sizeInput.value = size;
    target = array[Math.floor(Math.random() * array.length)];
    el.targetInput.value = target;
    fill = null;
    el.fillRow.style.display = "none";
    el.status.textContent = `Arreglo aleatorio creado con ${size} elementos.`;
    buildSteps();
  });

  el.clear.addEventListener("click", () => {
    array = [];
    size = 0;
    target = "";
    el.sizeInput.value = "";
    el.targetInput.value = "";
    fill = null;
    el.fillRow.style.display = "none";
    el.status.textContent = "Arreglo vaciado.";
    buildSteps();
  });

  el.play.addEventListener("click", () => {
    if (player.isPlaying()) {
      player.pause();
      el.play.textContent = "▶ Buscar";
    } else {
      if (numericTarget() === null) {
        el.status.textContent = "Escribe un valor en «Buscar» antes de reproducir.";
        return;
      }
      pendingDeleteIndex = null; // una reproducción normal no borra nada
      focusTitle(); // El foco se queda en el título; la página no se mueve.
      player.play();
      el.play.textContent = "⏸ Pausa";
    }
  });
  el.delete.addEventListener("click", startDelete);
  el.next.addEventListener("click", () => player.next());
  el.prev.addEventListener("click", () => player.prev());
  el.reset.addEventListener("click", () => player.reset());
  el.speed.addEventListener("change", () => player.setSpeed(parseInt(el.speed.value, 10)));

  // --- Inicialización (arreglo VACÍO por defecto) ---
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
