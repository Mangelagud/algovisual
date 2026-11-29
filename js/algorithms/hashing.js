/**
 * hashing.js — Funciones hash y operaciones sobre tablas hash que generan
 * "pasos" para visualizar (mismo patrón que algorithms/search.js).
 *
 * Funciones hash soportadas (sobre claves enteras no negativas):
 *  - "mod":        h(k) = k mod M
 *  - "mid-square": elevar k al cuadrado y tomar dígitos centrales, luego mod M
 *  - "truncation": tomar ciertos dígitos de la clave (los menos significativos)
 *                  y aplicar mod M.
 *
 * Estrategias de colisión:
 *  - "chaining":  cada cubeta es una lista; al colisionar, se añade a la lista.
 *  - "linear":    direccionamiento abierto con sondeo lineal: si la cubeta está
 *                 ocupada, se prueba la siguiente (circularmente).
 *
 * Un "paso" tiene esta forma (los campos no usados van en null):
 * {
 *   probe:    índice de cubeta que se está mirando ahora (o null),
 *   home:     índice "hogar" calculado por la función hash (o null),
 *   placed:   índice donde finalmente se colocó/encontró la clave (o null),
 *   chainPos: posición dentro de la lista (solo encadenamiento) (o null),
 *   collided: true si en este paso hubo colisión,
 *   message:  texto explicativo,
 *   hashDetail: texto con el cálculo de la función hash (o null),
 * }
 */

// ---------- Funciones hash ----------

/**
 * Calcula el hash y devuelve { index, detail } donde `detail` explica el cálculo.
 * @param {number} key   clave entera no negativa
 * @param {number} M     tamaño de la tabla (número de cubetas)
 * @param {string} fn    "mod" | "mid-square" | "truncation"
 */
export function computeHash(key, M, fn) {
  switch (fn) {
    case "mid-square":
      return midSquareHash(key, M);
    case "truncation":
      return truncationHash(key, M);
    case "mod":
    default:
      return modHash(key, M);
  }
}

function modHash(key, M) {
  const index = key % M;
  return { index, detail: `h(${key}) = ${key} mod ${M} = ${index}` };
}

function midSquareHash(key, M) {
  const sq = key * key;
  const s = String(sq);
  // Tomamos 2 dígitos centrales (o los que haya si es muy corto).
  const take = Math.min(2, s.length);
  const start = Math.max(0, Math.floor((s.length - take) / 2));
  const middle = s.substr(start, take);
  const midNum = parseInt(middle, 10);
  const index = midNum % M;
  return {
    index,
    detail: `h(${key}): ${key}² = ${sq}; centro = "${middle}" (${midNum}); ${midNum} mod ${M} = ${index}`,
  };
}

function truncationHash(key, M) {
  // Tomamos los 2 dígitos menos significativos.
  const s = String(key);
  const take = Math.min(2, s.length);
  const trunc = s.slice(-take);
  const truncNum = parseInt(trunc, 10);
  const index = truncNum % M;
  return {
    index,
    detail: `h(${key}): últimos ${take} díg. = "${trunc}" (${truncNum}); ${truncNum} mod ${M} = ${index}`,
  };
}

// ---------- Operaciones (generan pasos) ----------

/**
 * Inserta una clave y devuelve los pasos de la animación.
 * @param {object} table  estado de la tabla: { M, strategy, buckets }
 *   - chaining: buckets[i] es un array de claves.
 *   - linear:   buckets[i] es una clave o null.
 * @param {number} key
 * @param {string} fn  función hash
 */
export function insertSteps(table, key, fn) {
  const { M, strategy, buckets } = table;
  const { index: home, detail } = computeHash(key, M, fn);
  const steps = [];

  steps.push({
    probe: null,
    home,
    placed: null,
    chainPos: null,
    collided: false,
    hashDetail: detail,
    message: `Insertar ${key}: su cubeta hogar es ${home}.`,
  });

  if (strategy === "chaining") {
    const list = buckets[home] || [];
    const collided = list.length > 0;
    steps.push({
      probe: home,
      home,
      placed: home,
      chainPos: list.length,
      collided,
      hashDetail: detail,
      message: collided
        ? `La cubeta ${home} ya tiene ${list.length} elemento(s): colisión. Añadimos ${key} al final de la lista.`
        : `La cubeta ${home} está libre. Colocamos ${key}.`,
    });
    return { steps, result: { index: home, collided } };
  }

  // Direccionamiento abierto con sondeo lineal.
  let probes = 0;
  for (let step = 0; step < M; step++) {
    const i = (home + step) % M;
    probes++;
    const occupied = buckets[i] !== null && buckets[i] !== undefined;
    const collided = step > 0 || occupied;

    if (!occupied) {
      steps.push({
        probe: i,
        home,
        placed: i,
        chainPos: null,
        collided: step > 0,
        hashDetail: detail,
        message:
          step === 0
            ? `La cubeta ${i} está libre. Colocamos ${key}.`
            : `Cubeta ${i} libre tras ${step} salto(s). Colocamos ${key} aquí (reasignación).`,
      });
      return { steps, result: { index: i, collided: step > 0, probes } };
    }

    steps.push({
      probe: i,
      home,
      placed: null,
      chainPos: null,
      collided: true,
      hashDetail: detail,
      message: `Cubeta ${i} ocupada por ${buckets[i]}: colisión. Probamos la siguiente (sondeo lineal).`,
    });
  }

  steps.push({
    probe: null,
    home,
    placed: null,
    chainPos: null,
    collided: true,
    hashDetail: detail,
    message: `La tabla está llena: no se pudo insertar ${key}.`,
  });
  return { steps, result: { index: -1, collided: true, probes, full: true } };
}

/**
 * Busca una clave y devuelve los pasos.
 */
export function searchSteps(table, key, fn) {
  const { M, strategy, buckets } = table;
  const { index: home, detail } = computeHash(key, M, fn);
  const steps = [];

  steps.push({
    probe: null,
    home,
    placed: null,
    chainPos: null,
    collided: false,
    hashDetail: detail,
    message: `Buscar ${key}: empezamos por su cubeta hogar ${home}.`,
  });

  if (strategy === "chaining") {
    const list = buckets[home] || [];
    for (let j = 0; j < list.length; j++) {
      const match = list[j] === key;
      steps.push({
        probe: home,
        home,
        placed: match ? home : null,
        chainPos: j,
        collided: false,
        hashDetail: detail,
        message: match
          ? `Encontrado ${key} en la cubeta ${home}, posición ${j} de la lista.`
          : `Posición ${j} de la cubeta ${home} tiene ${list[j]}, no coincide. Seguimos en la lista.`,
      });
      if (match) return { steps, result: { index: home, chainPos: j, found: true } };
    }
    steps.push({
      probe: home,
      home,
      placed: null,
      chainPos: null,
      collided: false,
      hashDetail: detail,
      message: `${key} no está en la lista de la cubeta ${home}.`,
    });
    return { steps, result: { found: false } };
  }

  // Sondeo lineal.
  for (let step = 0; step < M; step++) {
    const i = (home + step) % M;
    const val = buckets[i];
    if (val === null || val === undefined) {
      steps.push({
        probe: i,
        home,
        placed: null,
        chainPos: null,
        collided: false,
        hashDetail: detail,
        message: `Cubeta ${i} vacía: ${key} no está en la tabla.`,
      });
      return { steps, result: { found: false } };
    }
    const match = val === key;
    steps.push({
      probe: i,
      home,
      placed: match ? i : null,
      chainPos: null,
      collided: !match && step > 0,
      hashDetail: detail,
      message: match
        ? `Encontrado ${key} en la cubeta ${i}.`
        : `Cubeta ${i} tiene ${val}, no coincide. Probamos la siguiente.`,
    });
    if (match) return { steps, result: { index: i, found: true } };
  }

  steps.push({
    probe: null,
    home,
    placed: null,
    chainPos: null,
    collided: false,
    hashDetail: detail,
    message: `Recorrimos toda la tabla: ${key} no está.`,
  });
  return { steps, result: { found: false } };
}

/**
 * Comprueba si una clave ya existe en la tabla (para impedir repetidos).
 * Devuelve true/false (sin generar pasos).
 */
export function keyExists(table, key) {
  const { M, strategy, buckets, fn } = table;
  const { index: home } = computeHash(key, M, fn || "mod");
  if (strategy === "chaining") {
    return (buckets[home] || []).includes(key);
  }
  for (let step = 0; step < M; step++) {
    const i = (home + step) % M;
    const val = buckets[i];
    if (val === null || val === undefined) return false; // hueco => no está
    if (val === key) return true;
  }
  return false;
}

/**
 * Elimina una clave y devuelve los pasos de la animación.
 *
 * - Encadenamiento: se quita de la lista y los siguientes se corren hacia
 *   adelante (comportamiento natural de un array con splice).
 * - Sondeo lineal: se vacía la cubeta y luego se RE-INSERTA (rehash) el grupo
 *   contiguo que le sigue, para que las claves desplazadas por colisión puedan
 *   volver a su posición óptima y no se rompa la búsqueda.
 *
 * El `result` incluye `ops`: la secuencia de cambios a aplicar sobre el estado
 * real (la UI los aplica al terminar la animación).
 */
export function deleteSteps(table, key, fn) {
  const { M, strategy, buckets } = table;
  const { index: home, detail } = computeHash(key, M, fn);
  const steps = [];

  steps.push({
    probe: null, home, placed: null, chainPos: null, collided: false,
    hashDetail: detail,
    message: `Eliminar ${key}: su cubeta hogar es ${home}.`,
  });

  if (strategy === "chaining") {
    const list = buckets[home] || [];
    for (let j = 0; j < list.length; j++) {
      const match = list[j] === key;
      steps.push({
        probe: home, home, placed: null, chainPos: j,
        collided: false,
        deleting: match ? home : null, // rojo: nodo que se va a eliminar
        hashDetail: detail,
        message: match
          ? `Encontrado ${key} en la cubeta ${home}, posición ${j}. Lo eliminamos y los siguientes se corren.`
          : `Posición ${j} tiene ${list[j]}, no coincide. Seguimos recorriendo la lista.`,
      });
      if (match) {
        return {
          steps,
          result: { found: true, ops: [{ type: "chainRemove", home, pos: j }] },
        };
      }
    }
    steps.push({
      probe: home, home, placed: null, chainPos: null, collided: false,
      hashDetail: detail,
      message: `${key} no está en la cubeta ${home}: nada que eliminar.`,
    });
    return { steps, result: { found: false, ops: [] } };
  }

  // --- Sondeo lineal: localizar, vaciar y rehash del cluster ---
  let foundAt = -1;
  for (let step = 0; step < M; step++) {
    const i = (home + step) % M;
    const val = buckets[i];
    if (val === null || val === undefined) {
      steps.push({
        probe: i, home, placed: null, chainPos: null, collided: false,
        hashDetail: detail,
        message: `Cubeta ${i} vacía: ${key} no está en la tabla.`,
      });
      return { steps, result: { found: false, ops: [] } };
    }
    const match = val === key;
    steps.push({
      probe: i, home, placed: null, chainPos: null,
      collided: false,
      deleting: match ? i : null, // rojo: cubeta cuyo elemento se eliminará
      snapshot: buckets.slice(), // estado original (el elemento aún presente)
      hashDetail: detail,
      message: match
        ? `Encontrado ${key} en la cubeta ${i}. Lo eliminamos.`
        : `Cubeta ${i} tiene ${val}, no coincide. Probamos la siguiente.`,
    });
    if (match) { foundAt = i; break; }
  }

  if (foundAt === -1) {
    steps.push({
      probe: null, home, placed: null, chainPos: null, collided: false,
      hashDetail: detail,
      message: `Recorrimos toda la tabla: ${key} no está.`,
    });
    return { steps, result: { found: false, ops: [] } };
  }

  // Construir las operaciones: vaciar foundAt, luego rehash del cluster contiguo
  // usando el algoritmo de borrado de Knuth (Algorithm R) para direccionamiento
  // abierto. Mantenemos un "hueco" (gap) y recorremos el grupo contiguo: un
  // elemento se mueve al hueco SOLO si su cubeta hogar NO queda estrictamente
  // entre el hueco y su posición actual (de forma circular). Así ningún
  // elemento se coloca antes de su hogar y las búsquedas no se rompen.
  const ops = [{ type: "clear", index: foundAt }];
  const sim = buckets.slice();
  sim[foundAt] = null;

  let gap = foundAt;
  let j = (gap + 1) % M;
  while (sim[j] !== null && sim[j] !== undefined) {
    const movingKey = sim[j];
    const { index: h } = computeHash(movingKey, M, fn);

    // ¿Se puede mover movingKey (en j) hacia el hueco (gap)?
    // Regla clásica de Knuth: se mueve si el hogar `h` NO cae dentro del
    // intervalo circular (gap, j]. Con los índices "desenrollados" alrededor
    // del círculo, esto se expresa así:
    const canMove =
      gap <= j
        ? h <= gap || h > j
        : h <= gap && h > j;

    if (canMove) {
      sim[gap] = movingKey;
      sim[j] = null;
      steps.push({
        probe: gap, home: h, placed: gap, chainPos: null, collided: false,
        snapshot: sim.slice(), // estado ya con el movimiento aplicado
        hashDetail: `rehash(${movingKey}): hogar ${h}`,
        message: `Reacomodo: ${movingKey} (hogar ${h}) sube de la cubeta ${j} a la ${gap} para ocupar el hueco.`,
      });
      ops.push({ type: "move", from: j, to: gap, key: movingKey });
      gap = j; // el hueco se desplaza a la posición que se liberó
    }
    j = (j + 1) % M;
  }

  return { steps, result: { found: true, ops } };
}
