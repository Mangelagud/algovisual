/**
 * hashing.js (módulo UI) — Tabla hash interactiva.
 *
 * Permite elegir la función hash (módulo, mid-square, truncamiento) y la
 * estrategia de colisión (encadenamiento o sondeo lineal), e insertar / buscar
 * claves viendo la animación paso a paso (colisiones incluidas).
 *
 * Reutiliza el StepPlayer y el patrón de "pasos" de los algoritmos.
 */

import { StepPlayer } from "../engine.js";
import {
  insertSteps,
  searchSteps,
  deleteSteps,
  keyExists,
  computeHash,
} from "../algorithms/hashing.js";

export function renderHashing(container) {
  // --- Estado ---
  let M = 11; // tamaño de la tabla (primo => mejor dispersión con mod)
  let fn = "mod"; // mod | mid-square | truncation | binary
  let strategy = "chaining"; // chaining | linear | nested
  let keySize = 2; // dígitos por clave
  let nestedCap = 4; // capacidad del sub-arreglo en la estrategia "nested"
  let buckets = emptyBuckets();
  let count = 0; // número de claves almacenadas
  let collisions = 0; // colisiones acumuladas

  function emptyBuckets() {
    // chaining y nested usan arrays por cubeta; linear usa una celda.
    return strategy === "linear"
      ? Array.from({ length: M }, () => null)
      : Array.from({ length: M }, () => []);
  }

  container.innerHTML = `
    <section class="panel">
      <h2 id="hash-titulo" tabindex="-1">Hashing y colisiones</h2>
      <p>
        Una <strong>tabla hash</strong> coloca cada clave en una cubeta calculada
        por una <strong>función hash</strong>. Cuando dos claves caen en la misma
        cubeta ocurre una <strong>colisión</strong>, que se resuelve según la
        estrategia elegida.
      </p>

      <div class="controls">
        <label>Función hash:
          <select class="select" id="fn">
            <option value="mod">Módulo (k mod M)</option>
            <option value="mid-square">Cuadrado (mid-square)</option>
            <option value="truncation">Truncamiento</option>
            <option value="binary">Binaria (bits)</option>
          </select>
        </label>
        <label>Colisiones:
          <select class="select" id="strategy">
            <option value="chaining">Encadenamiento</option>
            <option value="linear">Reasignación (sondeo lineal)</option>
            <option value="nested">Arreglos anidados</option>
          </select>
        </label>
        <label>Tamaño tabla (M):
          <input class="input" id="m-input" type="number" min="2" max="40" style="width:80px" value="11" />
        </label>
        <label>Dígitos de clave:
          <input class="input" id="key-size-input" type="number" min="1" max="9" style="width:70px" value="2" />
        </label>
        <label id="cap-label" style="display:none;">Capacidad sub-arreglo:
          <input class="input" id="cap-input" type="number" min="1" max="8" style="width:70px" value="4" />
        </label>
        <button class="btn secondary" id="rebuild">Reiniciar tabla</button>
      </div>

      <div class="controls">
        <label>Clave:
          <input class="input" id="key-input" type="number" style="width:100px" placeholder="valor" />
        </label>
        <button class="btn" id="insert">Insertar</button>
        <button class="btn secondary" id="search">Buscar</button>
        <button class="btn secondary" id="delete">🗑 Eliminar</button>
        <button class="btn secondary" id="random">Insertar aleatoria</button>
      </div>

      <div class="hash-detail" id="detail">Elige una función y estrategia, luego inserta claves.</div>

      <div class="legend">
        <span class="legend-item"><span class="swatch" style="border-color:var(--accent-2)"></span> Cubeta hogar</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--compare)"></span> Sondeando</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--bad)"></span> Colisión</span>
        <span class="legend-item"><span class="swatch" style="border-color:var(--found)"></span> Colocada / encontrada</span>
      </div>

      <div class="stat-row">
        <span class="stat">Elementos: <strong id="stat-count">0</strong></span>
        <span class="stat">Factor de carga (α): <strong id="stat-load">0.00</strong></span>
        <span class="stat">Colisiones acumuladas: <strong id="stat-collisions">0</strong></span>
      </div>

      <div class="hash-table" id="hash-table"></div>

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
        <h3 style="margin-top:0;">Sobre esta configuración</h3>
        <div id="info"></div>
      </section>
    </div>

    <section class="panel">
      <h3 style="margin-top:0;">Comparativa de estrategias de colisión</h3>
      <p class="hint">La fila resaltada es la estrategia activa. Las columnas de «accesos» muestran los valores medidos en tu tabla actual; la complejidad es teórica (α = factor de carga).</p>
      <div id="comparison"></div>
    </section>
  `;

  const el = {
    titulo: container.querySelector("#hash-titulo"),
    fn: container.querySelector("#fn"),
    strategy: container.querySelector("#strategy"),
    mInput: container.querySelector("#m-input"),
    keySizeInput: container.querySelector("#key-size-input"),
    capLabel: container.querySelector("#cap-label"),
    capInput: container.querySelector("#cap-input"),
    comparison: container.querySelector("#comparison"),
    rebuild: container.querySelector("#rebuild"),
    keyInput: container.querySelector("#key-input"),
    insert: container.querySelector("#insert"),
    search: container.querySelector("#search"),
    delete: container.querySelector("#delete"),
    random: container.querySelector("#random"),
    detail: container.querySelector("#detail"),
    table: container.querySelector("#hash-table"),
    statCount: container.querySelector("#stat-count"),
    statLoad: container.querySelector("#stat-load"),
    statCollisions: container.querySelector("#stat-collisions"),
    play: container.querySelector("#play"),
    prev: container.querySelector("#prev"),
    next: container.querySelector("#next"),
    speed: container.querySelector("#speed"),
    counter: container.querySelector("#step-counter"),
    status: container.querySelector("#status"),
    log: container.querySelector("#log"),
    info: container.querySelector("#info"),
  };

  const keyMax = () => Math.pow(10, keySize) - 1;
  const formatKey = (n) => String(n).padStart(keySize, "0");

  const UMBRAL = 30; // si M > UMBRAL, simplificamos la tabla

  // Decide qué índices de cubeta se dibujan (compresión para tablas grandes).
  function visibleIndices(step) {
    if (M <= UMBRAL) return Array.from({ length: M }, (_, i) => i);
    const keep = new Set([0, 1, M - 2, M - 1]); // primeras y últimas
    // Cubetas con contenido.
    for (let i = 0; i < M; i++) {
      const has =
        strategy === "chaining"
          ? buckets[i] && buckets[i].length
          : buckets[i] !== null && buckets[i] !== undefined;
      if (has) keep.add(i);
    }
    // Cubetas implicadas en el paso actual (+ vecinas para dar contexto).
    if (step) {
      [step.home, step.probe, step.placed].forEach((idx) => {
        if (Number.isInteger(idx) && idx >= 0 && idx < M) {
          keep.add(idx);
          if (idx > 0) keep.add(idx - 1);
          if (idx < M - 1) keep.add(idx + 1);
        }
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

  // --- Render de la tabla para un paso dado (o null = estado actual) ---
  // Si el paso trae un `snapshot` (p.ej. durante el reacomodo al eliminar),
  // dibujamos ese estado en lugar del estado "real" actual.
  function renderTable(step) {
    el.table.innerHTML = "";
    const src = (step && step.snapshot) ? step.snapshot : buckets;
    for (const tok of visibleIndices(step)) {
      if (tok === "gap") {
        const row = document.createElement("div");
        row.className = "hash-row";
        row.innerHTML = `<div class="hash-index">⋮</div><div class="hash-bucket empty"><span class="hash-empty-label">cubetas vacías omitidas…</span></div>`;
        el.table.appendChild(row);
        continue;
      }
      const i = tok;
      const row = document.createElement("div");
      row.className = "hash-row";

      const idx = document.createElement("div");
      idx.className = "hash-index";
      idx.textContent = i;
      row.appendChild(idx);

      const bucket = document.createElement("div");
      bucket.className = "hash-bucket";
      bucket.dataset.index = i;

      // Resaltado según el paso.
      if (step) {
        if (step.deleting === i) bucket.classList.add("deleting");
        else if (step.placed === i) bucket.classList.add("placed");
        else if (step.probe === i && step.collided) bucket.classList.add("collided");
        else if (step.probe === i) bucket.classList.add("probe");
        else if (step.home === i) bucket.classList.add("home");
      }

      const isListLike = strategy === "chaining" || strategy === "nested";
      const content = isListLike ? (src[i] || []) : bucketAsList(src[i]);

      if (strategy === "nested") {
        // Mini-rejilla de ranuras fijas (capacidad nestedCap).
        bucket.classList.add("nested-bucket");
        if (content.length === 0) bucket.classList.add("empty");
        for (let slot = 0; slot < nestedCap; slot++) {
          const filled = slot < content.length;
          const keyEl = document.createElement("span");
          keyEl.className = "hash-key slot";
          if (!filled) {
            keyEl.classList.add("slot-empty");
            keyEl.textContent = "·";
          } else {
            if (step && step.deleting === i && step.chainPos === slot) keyEl.classList.add("deleting");
            else if (step && step.placed === i && step.chainPos === slot) keyEl.classList.add("active");
            else if (step && step.probe === i && step.chainPos === slot) keyEl.classList.add("comparing");
            else if (step && step.probe === i && typeof step.chainPos === "number" && slot < step.chainPos) keyEl.classList.add("dim");
            keyEl.textContent = formatKey(content[slot]);
          }
          bucket.appendChild(keyEl);
        }
        row.appendChild(bucket);
        el.table.appendChild(row);
        continue;
      }

      if (!content || content.length === 0) {
        bucket.classList.add("empty");
        bucket.innerHTML = `<span class="hash-empty-label">vacía</span>`;
      } else {
        content.forEach((k, j) => {
          const keyEl = document.createElement("span");
          keyEl.className = "hash-key";
          if (step && strategy === "chaining") {
            // Resaltado nodo por nodo en la cadena:
            //  - rojo (deleting) el nodo que se va a eliminar,
            //  - verde (active) si es el nodo encontrado/colocado,
            //  - amarillo (comparing) el nodo que se está revisando ahora,
            //  - tenue (dim) los nodos ya revisados antes en este recorrido.
            if (step.deleting === i && step.chainPos === j) {
              keyEl.classList.add("deleting");
            } else if (step.placed === i && step.chainPos === j) {
              keyEl.classList.add("active");
            } else if (step.probe === i && step.chainPos === j) {
              keyEl.classList.add("comparing");
            } else if (step.probe === i && typeof step.chainPos === "number" && j < step.chainPos) {
              keyEl.classList.add("dim");
            }
          }
          if (step && strategy === "linear") {
            if (step.deleting === i) keyEl.classList.add("deleting");
            else if (step.placed === i) keyEl.classList.add("active");
          }
          keyEl.textContent = formatKey(k);
          bucket.appendChild(keyEl);
          if (strategy === "chaining" && j < content.length - 1) {
            const arrow = document.createElement("span");
            arrow.className = "chain-arrow";
            arrow.textContent = "→";
            bucket.appendChild(arrow);
          }
        });
      }
      row.appendChild(bucket);
      el.table.appendChild(row);
    }
  }

  // Enfoca (hace scroll a) la cubeta implicada en el paso actual.
  function focusBucket(step) {
    if (!step) return;
    const idx = step.placed ?? step.probe ?? step.home;
    if (idx === null || idx === undefined) return;
    const bucket = el.table.querySelector(`.hash-bucket[data-index="${idx}"]`);
    if (bucket) bucket.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function bucketAsList(v) {
    return v === null || v === undefined ? [] : [v];
  }

  function renderStats() {
    el.statCount.textContent = count;
    el.statLoad.textContent = (count / M).toFixed(2);
    el.statCollisions.textContent = collisions;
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
    const fnText = {
      mod: "<strong>Módulo:</strong> h(k) = k mod M. Simple y rápida; M primo mejora la dispersión.",
      "mid-square": "<strong>Mid-square:</strong> se eleva la clave al cuadrado y se toman dígitos centrales, luego mod M. Mezcla bien los bits de la clave.",
      truncation: "<strong>Truncamiento:</strong> se toman algunos dígitos de la clave (aquí los menos significativos) y mod M. Muy rápida pero puede dispersar mal si esos dígitos se repiten.",
      binary: "<strong>Binaria (bits):</strong> se usa la clave en base 2 y se toman sus b = ⌈log₂M⌉ bits menos significativos (equivale a k mod 2ᵇ). El detalle muestra la clave en binario.",
    }[fn];
    const stratText = {
      chaining: "<strong>Encadenamiento:</strong> cada cubeta guarda una lista. Las colisiones se añaden a la lista; el factor de carga puede superar 1. Acceso promedio O(1 + α).",
      linear: "<strong>Sondeo lineal:</strong> si la cubeta está ocupada, se prueba la siguiente (circular). No usa memoria extra, pero sufre <em>agrupamiento</em>; requiere α < 1.",
      nested: `<strong>Arreglos anidados:</strong> cada cubeta tiene un sub-arreglo de capacidad fija (${nestedCap}). Las colisiones ocupan ranuras del sub-arreglo; si se llena, hay <em>overflow</em>. Acceso contiguo en memoria (buena localidad).`,
    }[strategy];
    el.info.innerHTML = `<p>${fnText}</p><p>${stratText}</p>
      <p class="hint">Factor de carga α = elementos / M. Cuanto mayor, más colisiones.</p>`;
  }

  // --- Panel comparativo de tiempos de acceso ---
  // Mide, sobre la tabla ACTUAL, el promedio y el peor caso de accesos
  // (comparaciones/sondeos) de una búsqueda EXITOSA para cada estrategia.
  function accessMetrics() {
    // Accesos para encontrar cada clave según la estrategia.
    const perKey = []; // número de accesos por clave almacenada
    if (strategy === "linear") {
      for (let i = 0; i < M; i++) {
        const v = buckets[i];
        if (v === null || v === undefined) continue;
        const { index: h } = computeHashLocal(v);
        // distancia circular desde el hogar hasta la posición actual + 1
        perKey.push(((i - h + M) % M) + 1);
      }
    } else {
      // chaining / nested: accesos = posición dentro de la lista + 1
      for (let i = 0; i < M; i++) {
        const list = buckets[i] || [];
        for (let j = 0; j < list.length; j++) perKey.push(j + 1);
      }
    }
    if (perKey.length === 0) return { avg: 0, worst: 0, n: 0 };
    const avg = perKey.reduce((a, b) => a + b, 0) / perKey.length;
    const worst = Math.max(...perKey);
    return { avg, worst, n: perKey.length };
  }

  function computeHashLocal(k) {
    return computeHash(k, M, fn);
  }

  function renderComparison() {
    const alpha = (count / M);
    const m = accessMetrics();
    const rows = [
      {
        key: "chaining",
        name: "Encadenamiento",
        avgT: "O(1 + α)",
        worstT: "O(n)",
      },
      {
        key: "linear",
        name: "Sondeo lineal",
        avgT: "O(1/(1−α))*",
        worstT: "O(n)",
      },
      {
        key: "nested",
        name: `Arreglos anidados (cap ${nestedCap})`,
        avgT: "O(1 + α)",
        worstT: `O(${nestedCap})`,
      },
    ];
    const body = rows
      .map((r) => {
        const active = r.key === strategy;
        const avgReal = active && m.n ? m.avg.toFixed(2) : "—";
        const worstReal = active && m.n ? m.worst : "—";
        return `<tr style="${active ? "background:rgba(79,156,255,0.12);" : ""}">
          <td>${r.name}${active ? " <strong>(activa)</strong>" : ""}</td>
          <td><code>${r.avgT}</code></td>
          <td><code>${r.worstT}</code></td>
          <td>${avgReal}</td>
          <td>${worstReal}</td>
        </tr>`;
      })
      .join("");
    el.comparison.innerHTML = `
      <table class="complexity-table">
        <tr>
          <th>Estrategia</th>
          <th>Acceso promedio (teórico)</th>
          <th>Peor caso (teórico)</th>
          <th>Accesos promedio (medido)</th>
          <th>Peor caso (medido)</th>
        </tr>
        ${body}
      </table>
      <p class="hint">Estado actual: α = ${alpha.toFixed(2)} · elementos = ${count} · M = ${M}.
      *En sondeo lineal el promedio para búsqueda exitosa es ≈ ½(1 + 1/(1−α)). Los valores «medidos» corresponden solo a la estrategia activa.</p>`;
  }

  // --- Reproductor ---
  let steps = [];
  let onDone = null; // callback al terminar la animación (aplica el cambio real)

  const player = new StepPlayer({
    onRender: (step, index, total) => {
      renderTable(step);
      renderLog(steps, index);
      el.detail.textContent = step.hashDetail || "";
      el.status.textContent = step.message;
      el.counter.textContent = `Paso ${index + 1} / ${total}`;
      el.play.textContent = player.isPlaying() ? "⏸ Pausa" : "▶ Reproducir";
      // Enfocar la cubeta que se está operando.
      focusBucket(step);
    },
    onFinish: () => {
      el.play.textContent = "▶ Reproducir";
      if (onDone) {
        const cb = onDone;
        onDone = null;
        cb();
      }
      lockConfig(false); // reactivar controles (respetando si hay datos)
      // Al terminar, volver a la parte de arriba (el título).
      setTimeout(() => {
        el.titulo.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 400);
    },
  });

  function focusTitle() {
    el.titulo.focus({ preventScroll: true });
  }

  // Bloquea/desbloquea los controles de configuración mientras corre una
  // animación, y además bloquea función/estrategia cuando la tabla tiene datos
  // (no se puede cambiar de función hash ni de método de colisión en una misma
  // tabla con elementos: hay que reiniciar).
  function lockConfig(animating) {
    const hasData = count > 0;
    el.fn.disabled = animating || hasData;
    el.strategy.disabled = animating || hasData;
    el.mInput.disabled = animating || hasData;
    el.keySizeInput.disabled = animating || hasData;
    el.capInput.disabled = animating || hasData;
    el.fn.title = hasData
      ? "No se puede cambiar la función con datos en la tabla. Reinicia la tabla."
      : "";
    el.strategy.title = el.fn.title;
    // Botones de operación deshabilitados mientras anima.
    el.insert.disabled = animating;
    el.search.disabled = animating;
    el.delete.disabled = animating;
    el.random.disabled = animating;
  }

  function readKey() {
    const k = parseInt(el.keyInput.value, 10);
    if (Number.isNaN(k) || k < 0) {
      el.status.textContent = "Ingresa una clave entera no negativa.";
      return null;
    }
    if (k > keyMax()) {
      el.status.textContent = `La clave no cabe en ${keySize} dígito(s) (máximo ${keyMax()}).`;
      return null;
    }
    return k;
  }

  function tableState() {
    return { M, strategy, buckets, fn, nestedCap };
  }

  // --- Operaciones ---
  function doInsert(key) {
    // No se permiten claves repetidas.
    if (keyExists(tableState(), key)) {
      el.status.textContent = `La clave ${formatKey(key)} ya está en la tabla: no se permiten repetidas.`;
      return;
    }
    const { steps: s, result } = insertSteps(tableState(), key, fn);
    steps = s;
    onDone = () => {
      if (result.full) {
        el.status.textContent = `La tabla está llena (α = ${(count / M).toFixed(2)}). No se insertó ${key}.`;
        return;
      }
      if (result.overflow) {
        el.status.textContent = `El sub-arreglo de la cubeta ${result.index} está lleno (capacidad ${nestedCap}). No se insertó ${key}.`;
        return;
      }
      if (strategy === "chaining" || strategy === "nested") {
        buckets[result.index].push(key);
      } else {
        buckets[result.index] = key;
      }
      count++;
      if (result.collided) collisions++;
      renderStats();
      renderComparison();
      renderTable(null);
    };
    startAnimation();
  }

  function doSearch(key) {
    const { steps: s } = searchSteps(tableState(), key, fn);
    steps = s;
    onDone = null;
    startAnimation();
  }

  function doDelete(key) {
    const { steps: s, result } = deleteSteps(tableState(), key, fn);
    steps = s;
    onDone = () => {
      if (!result.found) return;
      // Durante la animación el elemento se vio en rojo y, con snapshots, el
      // reacomodo. Aplicamos el estado final real tras una breve pausa.
      const applyRemoval = () => {
        for (const op of result.ops) {
          if (op.type === "chainRemove") {
            buckets[op.home].splice(op.pos, 1);
          } else if (op.type === "clear") {
            buckets[op.index] = null;
          } else if (op.type === "move") {
            buckets[op.to] = op.key;
            if (buckets[op.from] === op.key) buckets[op.from] = null;
          }
        }
        count = Math.max(0, count - 1);
        renderStats();
        renderComparison();
        renderTable(null);
      };
      setTimeout(applyRemoval, 150);
    };
    startAnimation();
  }

  function startAnimation() {
    lockConfig(true);
    player.load(steps);
    focusTitle();
    player.play();
    el.play.textContent = "⏸ Pausa";
  }

  // --- Reconstruir la tabla (al cambiar M, estrategia, etc.) ---
  function rebuild() {
    const m = parseInt(el.mInput.value, 10);
    if (Number.isNaN(m) || m < 2 || m > 40) {
      el.status.textContent = "El tamaño de la tabla (M) debe estar entre 2 y 40.";
      return;
    }
    const k = parseInt(el.keySizeInput.value, 10);
    if (Number.isNaN(k) || k < 1 || k > 9) {
      el.status.textContent = "Los dígitos de clave deben estar entre 1 y 9.";
      return;
    }
    const cap = parseInt(el.capInput.value, 10);
    if (el.strategy.value === "nested" && (Number.isNaN(cap) || cap < 1 || cap > 8)) {
      el.status.textContent = "La capacidad del sub-arreglo debe estar entre 1 y 8.";
      return;
    }
    M = m;
    keySize = k;
    nestedCap = Number.isNaN(cap) ? 4 : cap;
    fn = el.fn.value;
    strategy = el.strategy.value;
    buckets = emptyBuckets();
    count = 0;
    collisions = 0;
    steps = [];
    onDone = null;
    player.pause();
    el.detail.textContent = "Tabla reiniciada.";
    el.status.textContent = `Tabla nueva: M = ${M}, función «${fn}», colisiones por «${strategy}».`;
    el.log.innerHTML = "";
    el.counter.textContent = "";
    renderStats();
    renderInfo();
    renderComparison();
    renderTable(null);
    lockConfig(false); // tabla vacía => controles de config habilitados
  }

  // Muestra/oculta el campo de capacidad según la estrategia seleccionada.
  function toggleCapField() {
    el.capLabel.style.display = el.strategy.value === "nested" ? "" : "none";
  }

  // --- Eventos ---
  el.fn.addEventListener("change", () => {
    fn = el.fn.value;
    renderInfo();
  });
  el.strategy.addEventListener("change", () => {
    // Cambiar de estrategia solo es posible con la tabla vacía; reconstruye.
    toggleCapField();
    rebuild();
  });
  el.capInput.addEventListener("change", () => {
    if (strategy === "nested") rebuild();
  });
  el.rebuild.addEventListener("click", rebuild);

  el.insert.addEventListener("click", () => {
    const key = readKey();
    if (key !== null) doInsert(key);
  });
  el.search.addEventListener("click", () => {
    const key = readKey();
    if (key !== null) doSearch(key);
  });
  el.delete.addEventListener("click", () => {
    const key = readKey();
    if (key !== null) doDelete(key);
  });
  el.keyInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const key = readKey();
      if (key !== null) doInsert(key);
    }
  });
  el.random.addEventListener("click", () => {
    const key = Math.floor(Math.random() * (keyMax() + 1));
    el.keyInput.value = key;
    doInsert(key);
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
  toggleCapField();
  renderInfo();
  renderStats();
  renderComparison();
  renderTable(null);
  lockConfig(false);

  return () => player.pause();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
