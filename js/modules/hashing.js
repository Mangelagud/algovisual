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
import { insertSteps, searchSteps } from "../algorithms/hashing.js";

export function renderHashing(container) {
  // --- Estado ---
  let M = 11; // tamaño de la tabla (primo => mejor dispersión con mod)
  let fn = "mod"; // mod | mid-square | truncation
  let strategy = "chaining"; // chaining | linear
  let keySize = 2; // dígitos por clave
  let buckets = emptyBuckets();
  let count = 0; // número de claves almacenadas
  let collisions = 0; // colisiones acumuladas

  function emptyBuckets() {
    return strategy === "chaining"
      ? Array.from({ length: M }, () => [])
      : Array.from({ length: M }, () => null);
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
          </select>
        </label>
        <label>Colisiones:
          <select class="select" id="strategy">
            <option value="chaining">Encadenamiento</option>
            <option value="linear">Reasignación (sondeo lineal)</option>
          </select>
        </label>
        <label>Tamaño tabla (M):
          <input class="input" id="m-input" type="number" min="2" max="40" style="width:80px" value="11" />
        </label>
        <label>Dígitos de clave:
          <input class="input" id="key-size-input" type="number" min="1" max="9" style="width:70px" value="2" />
        </label>
        <button class="btn secondary" id="rebuild">Reiniciar tabla</button>
      </div>

      <div class="controls">
        <label>Clave:
          <input class="input" id="key-input" type="number" style="width:100px" placeholder="valor" />
        </label>
        <button class="btn" id="insert">Insertar</button>
        <button class="btn secondary" id="search">Buscar</button>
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
  `;

  const el = {
    titulo: container.querySelector("#hash-titulo"),
    fn: container.querySelector("#fn"),
    strategy: container.querySelector("#strategy"),
    mInput: container.querySelector("#m-input"),
    keySizeInput: container.querySelector("#key-size-input"),
    rebuild: container.querySelector("#rebuild"),
    keyInput: container.querySelector("#key-input"),
    insert: container.querySelector("#insert"),
    search: container.querySelector("#search"),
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

  // --- Render de la tabla para un paso dado (o null = estado actual) ---
  function renderTable(step) {
    el.table.innerHTML = "";
    for (let i = 0; i < M; i++) {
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
        if (step.placed === i) bucket.classList.add("placed");
        else if (step.probe === i && step.collided) bucket.classList.add("collided");
        else if (step.probe === i) bucket.classList.add("probe");
        else if (step.home === i) bucket.classList.add("home");
      }

      const content = strategy === "chaining" ? buckets[i] : bucketAsList(buckets[i]);
      if (!content || content.length === 0) {
        bucket.classList.add("empty");
        bucket.innerHTML = `<span class="hash-empty-label">vacía</span>`;
      } else {
        content.forEach((k, j) => {
          const keyEl = document.createElement("span");
          keyEl.className = "hash-key";
          if (step && step.placed === i && step.chainPos === j) keyEl.classList.add("active");
          if (step && step.placed === i && step.chainPos === null && strategy === "linear")
            keyEl.classList.add("active");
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
    }[fn];
    const stratText = {
      chaining: "<strong>Encadenamiento:</strong> cada cubeta guarda una lista. Las colisiones se añaden a la lista; el factor de carga puede superar 1. Acceso promedio O(1 + α).",
      linear: "<strong>Sondeo lineal:</strong> si la cubeta está ocupada, se prueba la siguiente (circular). No usa memoria extra, pero sufre <em>agrupamiento</em>; requiere α < 1.",
    }[strategy];
    el.info.innerHTML = `<p>${fnText}</p><p>${stratText}</p>
      <p class="hint">Factor de carga α = elementos / M. Cuanto mayor, más colisiones.</p>`;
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
      el.status.textContent = `La clave no cabe en ${keySize} dígito(s) (máximo ${keyMax()}).`;
      return null;
    }
    return k;
  }

  // --- Operaciones ---
  function doInsert(key) {
    const table = { M, strategy, buckets };
    const { steps: s, result } = insertSteps(table, key, fn);
    steps = s;
    onDone = () => {
      if (result.full) {
        el.status.textContent = `La tabla está llena (α = ${(count / M).toFixed(2)}). No se insertó ${key}.`;
        return;
      }
      // Aplicar el cambio real al estado.
      if (strategy === "chaining") {
        buckets[result.index].push(key);
      } else {
        buckets[result.index] = key;
      }
      count++;
      if (result.collided) collisions++;
      renderStats();
      renderTable(null);
    };
    startAnimation();
  }

  function doSearch(key) {
    const table = { M, strategy, buckets };
    const { steps: s } = searchSteps(table, key, fn);
    steps = s;
    onDone = null;
    startAnimation();
  }

  function startAnimation() {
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
    M = m;
    keySize = k;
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
    renderTable(null);
  }

  // --- Eventos ---
  el.fn.addEventListener("change", () => { fn = el.fn.value; renderInfo(); el.status.textContent = "Función hash cambiada. Reinicia la tabla para empezar limpio si quieres."; });
  el.strategy.addEventListener("change", rebuild);
  el.rebuild.addEventListener("click", rebuild);

  el.insert.addEventListener("click", () => {
    const key = readKey();
    if (key !== null) doInsert(key);
  });
  el.search.addEventListener("click", () => {
    const key = readKey();
    if (key !== null) doSearch(key);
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
  renderInfo();
  renderStats();
  renderTable(null);

  return () => player.pause();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
