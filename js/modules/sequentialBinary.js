/**
 * sequentialBinary.js — Módulo de UI para búsqueda secuencial y binaria.
 *
 * Responsabilidades:
 *  - Dibujar el arreglo, los controles y los paneles de teoría.
 *  - Pedir los "pasos" al algoritmo (en algorithms/search.js).
 *  - Usar el StepPlayer para reproducirlos y pintar cada paso.
 *
 * Modelo de datos:
 *  - `array` contiene SOLO los valores ya ingresados (sin huecos permanentes).
 *  - Durante el llenado se usa `size` (tamaño declarado) y se muestran las
 *    casillas pendientes como huecos visuales. NO se puede buscar hasta que el
 *    arreglo esté completo.
 *  - Al eliminar un elemento se hace `splice`: los demás se corren y el arreglo
 *    disminuye de tamaño.
 *
 * Reglas de búsqueda:
 *  - Secuencial y binaria requieren el arreglo COMPLETO.
 *  - La binaria además requiere que el arreglo esté ORDENADO.
 *
 * Arreglos grandes (> UMBRAL): para no saturar la pantalla, solo se dibujan la
 *  primera casilla, la última, la casilla activa del paso y su entorno; el
 *  resto se colapsa en una celda "…".
 */

import { StepPlayer } from "../engine.js";
import { sequentialSearch, binarySearch } from "../algorithms/search.js";

const UMBRAL_COMPRESION = 30;

export function renderSequentialBinary(container) {
  // --- Estado del módulo ---
  let algo = "sequential";
  let size = 0; // tamaño declarado durante el llenado
  let array = []; // valores ingresados (el arreglo "real")
  let target = "";
  let filling = false; // true mientras se llena el arreglo
  let keySize = 2; // dígitos por clave; tamaño 2 => rango 0..99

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
        <label>Tamaño de la clave (dígitos):
          <input class="input" id="key-size-input" type="number" min="1" max="9" style="width:80px" value="2" />
        </label>
        <label>Tamaño del arreglo:
          <input class="input" id="size-input" type="number" min="1" max="1000" style="width:90px" placeholder="n" />
        </label>
        <button class="btn" id="create">Crear arreglo</button>
        <button class="btn secondary" id="random">Aleatorio</button>
        <button class="btn secondary" id="clear">Vaciar</button>
      </div>
      <p class="hint" id="key-range-hint"></p>

      <!-- Flujo de llenado: se muestra tras pulsar «Crear arreglo» -->
      <div class="controls" id="fill-row" style="display:none;">
        <span class="hint" id="fill-prompt"></span>
        <input class="input" id="fill-input" type="number" style="width:100px" placeholder="valor" />
        <button class="btn" id="fill-add">Agregar</button>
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

      <div class="controls">
        <button class="btn secondary" id="save" title="Descargar el arreglo en JSON">💾 Guardar JSON</button>
        <button class="btn secondary" id="load" title="Cargar un arreglo desde un archivo JSON">📁 Cargar JSON</button>
        <input type="file" id="load-input" accept="application/json,.json" style="display:none;" />
      </div>

      <div class="legend">
        <span class="legend-item"><span class="swatch" style="border-color:var(--compare)"></span> Comparando</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--accent-2)"></span> Punto medio</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--found)"></span> Encontrado</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--border);opacity:0.4"></span> Descartado / pendiente</span>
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

      <div class="status-bar" id="status">Define el tamaño de la clave y del arreglo, pulsa «Crear arreglo» y luego busca un valor.</div>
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
    keySizeInput: container.querySelector("#key-size-input"),
    keyRangeHint: container.querySelector("#key-range-hint"),
    sizeInput: container.querySelector("#size-input"),
    create: container.querySelector("#create"),
    random: container.querySelector("#random"),
    clear: container.querySelector("#clear"),
    fillRow: container.querySelector("#fill-row"),
    fillPrompt: container.querySelector("#fill-prompt"),
    fillInput: container.querySelector("#fill-input"),
    fillAdd: container.querySelector("#fill-add"),
    fillCancel: container.querySelector("#fill-cancel"),
    targetInput: container.querySelector("#target-input"),
    delete: container.querySelector("#delete"),
    sort: container.querySelector("#sort"),
    save: container.querySelector("#save"),
    load: container.querySelector("#load"),
    loadInput: container.querySelector("#load-input"),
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

  // --- Estado derivado ---
  const isComplete = () => !filling && array.length > 0;
  const isSorted = () =>
    array.every((v, i) => i === 0 || array[i - 1] <= v);

  // --- Manejo del "tamaño de la clave" (dígitos por elemento) ---
  // keySize = 2 => valores de 0 (00) a 99. Solo enteros no negativos.
  const keyMax = () => Math.pow(10, keySize) - 1; // p.ej. 2 => 99
  // Formatea un número con ceros a la izquierda según keySize: 7, keySize 2 => "07".
  const formatKey = (n) => String(n).padStart(keySize, "0");
  // Valida un valor contra el rango de la clave. Devuelve error (string) o null.
  function validateKey(v) {
    if (Number.isNaN(v)) return "Ingresa un número válido.";
    if (v < 0) return "Solo se permiten valores positivos (o cero).";
    if (v > keyMax())
      return `El valor ${v} no cabe en ${keySize} dígito(s). Rango permitido: 0 a ${keyMax()}.`;
    return null;
  }
  // Actualiza la pista de rango bajo los controles.
  function updateKeyHint() {
    el.keyRangeHint.textContent = `Con tamaño de clave ${keySize}, cada valor va de 0 (${formatKey(0)}) a ${keyMax()} (${formatKey(keyMax())}).`;
  }

  // --- Compresión de celdas para arreglos grandes ---
  // Durante el llenado dibujamos `size` casillas; si no, `array.length`.
  function totalCells() {
    return filling ? size : array.length;
  }

  function visibleTokens(step) {
    const n = totalCells();
    if (n <= UMBRAL_COMPRESION) {
      return Array.from({ length: n }, (_, i) => i);
    }
    const keep = new Set([0, n - 1]);
    // Durante el llenado, mostramos todas las casillas ya llenas + la siguiente.
    if (filling) {
      for (let i = 0; i < array.length; i++) keep.add(i);
      if (array.length < n) keep.add(array.length); // la casilla "actual"
    }
    if (step) {
      [step.compare, step.mid, step.found, step.lo, step.hi].forEach((idx) => {
        if (Number.isInteger(idx) && idx >= 0 && idx < n) keep.add(idx);
      });
    }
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

  function makeCell(i, step) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.index = i;
    const pending = filling && i >= array.length; // casilla aún no llenada
    const val = pending ? "·" : formatKey(array[i]);

    if (step && !pending) {
      const discarded = new Set(step.discarded || []);
      if (step.found === i) cell.classList.add("found");
      else if (step.compare === i) cell.classList.add("compare");
      else if (step.mid === i) cell.classList.add("mid");
      else if (discarded.has(i)) cell.classList.add("discarded");
    }

    const boxStyle = pending ? "opacity:0.4;border-style:dashed;" : "";
    cell.innerHTML = `<div class="cell-box" style="${boxStyle}">${val}</div><div class="cell-idx">${i}</div>`;
    return cell;
  }

  function makeGapCell() {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.innerHTML = `<div class="cell-box" style="border:none;background:none;">…</div><div class="cell-idx">&nbsp;</div>`;
    return cell;
  }

  function renderArray(step) {
    el.viz.innerHTML = "";
    if (totalCells() === 0) {
      el.viz.innerHTML = `<p class="hint" style="padding:1rem;">El arreglo está vacío. Indica un tamaño y pulsa «Crear arreglo».</p>`;
      return;
    }
    for (const tok of visibleTokens(step)) {
      el.viz.appendChild(tok === "gap" ? makeGapCell() : makeCell(tok, step));
    }
  }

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

  // --- El reproductor ---
  let steps = [];
  let pendingDeleteIndex = null;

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
      if (pendingDeleteIndex !== null) {
        const idx = pendingDeleteIndex;
        pendingDeleteIndex = null;
        animateDelete(idx);
      }
    },
  });

  function buildSteps() {
    const t = numericTarget();
    steps =
      algo === "sequential"
        ? sequentialSearch(array, t)
        : binarySearch(array, t);
    player.load(steps);
  }

  function numericTarget() {
    const t = parseInt(String(target).trim(), 10);
    return Number.isNaN(t) ? null : t;
  }

  function focusTitle() {
    el.titulo.focus({ preventScroll: true });
  }

  // --- Validación: ¿se puede buscar ahora mismo? ---
  // Devuelve un mensaje de error, o null si todo está en orden.
  function searchBlockedReason() {
    if (array.length === 0) return "No hay arreglo. Crea uno primero.";
    if (filling)
      return "El arreglo no está completo. Termina de llenarlo antes de buscar.";
    if (numericTarget() === null)
      return "Escribe un valor numérico en «Buscar».";
    if (numericTarget() > keyMax())
      return `El valor buscado no cabe en ${keySize} dígito(s) (máximo ${keyMax()}).`;
    if (algo === "binary" && !isSorted())
      return "La búsqueda binaria requiere el arreglo ordenado. Pulsa «Ordenar» primero.";
    return null;
  }

  // --- Flujo de creación del arreglo: tamaño de clave -> tamaño -> datos ---
  function startFill() {
    // 1) Validar el tamaño de la clave (dígitos por elemento).
    const k = parseInt(el.keySizeInput.value, 10);
    if (Number.isNaN(k) || k < 1 || k > 9) {
      el.status.textContent = "El tamaño de la clave debe ser un número entre 1 y 9.";
      return;
    }
    keySize = k;
    updateKeyHint();

    // 2) Validar el tamaño del arreglo.
    const n = parseInt(el.sizeInput.value, 10);
    if (Number.isNaN(n) || n < 1) {
      el.status.textContent = "Indica un tamaño de arreglo válido (mayor o igual a 1).";
      return;
    }
    size = n;
    array = []; // se irá llenando de izquierda a derecha
    filling = true;
    el.fillRow.style.display = "flex";
    el.fillInput.value = "";
    el.fillInput.focus();
    updateFillPrompt();
    renderArray(null);
  }

  function updateFillPrompt() {
    el.fillPrompt.textContent = `Valor ${array.length} de ${size} (rango 0 a ${keyMax()}):`;
  }

  function addFillValue() {
    if (!filling) return;
    const v = parseInt(el.fillInput.value, 10);
    // Validación contra el rango de la clave (incluye NaN y negativos).
    const err = validateKey(v);
    if (err) {
      el.status.textContent = `⚠ ${err}`;
      el.fillInput.focus();
      el.fillInput.select();
      return;
    }
    array.push(v);
    el.fillInput.value = "";
    el.fillInput.focus();

    if (array.length >= size) {
      // Llenado COMPLETO: ya se puede buscar.
      filling = false;
      el.fillRow.style.display = "none";
      el.status.textContent = `Arreglo creado con ${array.length} elementos. Ya puedes buscar.`;
      if (algo === "binary") warnIfUnsorted();
      buildSteps();
    } else {
      updateFillPrompt();
      renderArray(null);
    }
  }

  function cancelFill() {
    // Cancelar deja el arreglo vacío (incompleto = no utilizable).
    filling = false;
    array = [];
    size = 0;
    el.fillRow.style.display = "none";
    el.status.textContent = "Creación de arreglo cancelada.";
    renderArray(null);
  }

  // --- Eliminar: busca el valor y, al encontrarlo, lo quita (el arreglo encoge) ---
  function startDelete() {
    const reason = searchBlockedReason();
    if (reason) {
      el.status.textContent = reason;
      return;
    }
    buildSteps();
    const result = steps[steps.length - 1].found;
    pendingDeleteIndex = result;
    focusTitle();
    player.reset();
    player.play();
    el.play.textContent = "⏸ Pausa";
    if (result === null) {
      el.status.textContent = `El valor ${numericTarget()} no está en el arreglo, no hay nada que eliminar.`;
    }
  }

  // Anima el borrado de la celda y luego hace splice (los demás se corren).
  function animateDelete(index) {
    const cell = el.viz.querySelector(`.cell[data-index="${index}"]`);
    const doRemove = () => {
      array.splice(index, 1); // quita el elemento; el resto se corre a la izquierda
      size = array.length;
      el.status.textContent = `Elemento en la posición ${index} eliminado. El arreglo ahora tiene ${array.length} elementos.`;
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
    if (!isSorted()) {
      el.status.textContent =
        "⚠ La búsqueda binaria requiere el arreglo ordenado. Pulsa «Ordenar» para corregirlo.";
    }
  }

  // --- Guardar / Cargar JSON ---
  function saveJSON() {
    if (array.length === 0) {
      el.status.textContent = "No hay nada que guardar: el arreglo está vacío.";
      return;
    }
    const data = {
      type: "algovisual.array",
      version: 2,
      algo,
      keySize,
      array,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "arreglo.json";
    a.click();
    URL.revokeObjectURL(url);
    el.status.textContent = `Arreglo guardado (${array.length} elementos) en «arreglo.json».`;
  }

  function loadJSONFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        // Aceptamos tanto nuestro formato {array:[...]} como un array simple.
        const loaded = Array.isArray(data) ? data : data.array;
        if (
          !Array.isArray(loaded) ||
          loaded.some((n) => typeof n !== "number" || !Number.isInteger(n) || n < 0)
        ) {
          throw new Error("formato");
        }
        // Determinar el tamaño de la clave: el guardado, o el que baste para el
        // valor más grande del arreglo cargado.
        const maxInArray = loaded.length ? Math.max(...loaded) : 0;
        const digitsNeeded = Math.max(1, String(maxInArray).length);
        const savedKey = Array.isArray(data) ? null : data.keySize;
        keySize = savedKey && savedKey >= digitsNeeded ? savedKey : digitsNeeded;

        array = loaded.slice();
        size = array.length;
        filling = false;
        el.fillRow.style.display = "none";
        el.sizeInput.value = size;
        el.keySizeInput.value = keySize;
        updateKeyHint();
        el.status.textContent = `Arreglo cargado desde JSON (${size} elementos, clave de ${keySize} dígito(s)).`;
        if (algo === "binary") warnIfUnsorted();
        buildSteps();
      } catch {
        el.status.textContent =
          "No se pudo leer el JSON. Debe ser un arreglo de enteros no negativos o {\"array\": [...]}.";
      }
    };
    reader.onerror = () => {
      el.status.textContent = "Error al leer el archivo.";
    };
    reader.readAsText(file);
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

  el.targetInput.addEventListener("input", () => {
    target = el.targetInput.value;
    if (!filling && array.length) buildSteps();
  });

  el.sort.addEventListener("click", () => {
    if (filling) {
      el.status.textContent = "Termina de llenar el arreglo antes de ordenarlo.";
      return;
    }
    array.sort((a, b) => a - b);
    el.status.textContent = "Arreglo ordenado de forma ascendente.";
    buildSteps();
  });

  el.random.addEventListener("click", () => {
    // Tomar el tamaño de la clave del campo (validado).
    const k = parseInt(el.keySizeInput.value, 10);
    if (Number.isNaN(k) || k < 1 || k > 9) {
      el.status.textContent = "El tamaño de la clave debe ser un número entre 1 y 9.";
      return;
    }
    keySize = k;
    updateKeyHint();

    const n = parseInt(el.sizeInput.value, 10);
    const count = Number.isNaN(n) || n < 1 ? 10 : n;
    // Los valores respetan el rango de la clave: 0 a keyMax().
    // (No se cuelga aunque pidas 100+ porque permitimos repetidos.)
    array = Array.from(
      { length: count },
      () => Math.floor(Math.random() * (keyMax() + 1))
    );
    size = count;
    filling = false;
    if (algo === "binary") array.sort((a, b) => a - b);
    el.sizeInput.value = size;
    target = array[Math.floor(Math.random() * array.length)];
    el.targetInput.value = formatKey(target);
    el.fillRow.style.display = "none";
    el.status.textContent = `Arreglo aleatorio creado con ${size} elementos (clave de ${keySize} dígito(s)).`;
    buildSteps();
  });

  el.clear.addEventListener("click", () => {
    array = [];
    size = 0;
    target = "";
    filling = false;
    el.sizeInput.value = "";
    el.targetInput.value = "";
    el.fillRow.style.display = "none";
    el.status.textContent = "Arreglo vaciado.";
    renderArray(null);
  });

  el.keySizeInput.addEventListener("input", () => {
    const k = parseInt(el.keySizeInput.value, 10);
    if (!Number.isNaN(k) && k >= 1 && k <= 9) {
      keySize = k;
      updateKeyHint();
    } else {
      el.keyRangeHint.textContent = "⚠ El tamaño de la clave debe ser un número entre 1 y 9.";
    }
  });

  el.save.addEventListener("click", saveJSON);
  el.load.addEventListener("click", () => el.loadInput.click());
  el.loadInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) loadJSONFile(file);
    e.target.value = ""; // permite recargar el mismo archivo
  });

  el.play.addEventListener("click", () => {
    if (player.isPlaying()) {
      player.pause();
      el.play.textContent = "▶ Buscar";
      return;
    }
    const reason = searchBlockedReason();
    if (reason) {
      el.status.textContent = reason;
      return;
    }
    pendingDeleteIndex = null;
    focusTitle();
    player.play();
    el.play.textContent = "⏸ Pausa";
  });
  el.delete.addEventListener("click", startDelete);
  el.next.addEventListener("click", () => player.next());
  el.prev.addEventListener("click", () => player.prev());
  el.reset.addEventListener("click", () => player.reset());
  el.speed.addEventListener("change", () => player.setSpeed(parseInt(el.speed.value, 10)));

  // --- Inicialización (arreglo VACÍO por defecto) ---
  renderComplexity();
  updateKeyHint();
  renderArray(null);

  // Función de limpieza (detiene el temporizador al cambiar de módulo).
  return () => player.pause();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
