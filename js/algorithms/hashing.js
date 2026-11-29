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
    case "binary":
      return binaryHash(key, M);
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

/**
 * Hash binario por bits: se toma la clave en base 2 y se usan los `b` bits
 * menos significativos como índice, donde b = ceil(log2(M)). Equivale a
 * (k mod 2^b), ajustado con mod M por si 2^b > M.
 * Muestra la representación binaria resaltando los bits usados.
 */
function binaryHash(key, M) {
  const b = Math.max(1, Math.ceil(Math.log2(M))); // bits necesarios para M cubetas
  const bin = key.toString(2);
  const padded = bin.padStart(b, "0");
  const lowBits = padded.slice(-b); // b bits menos significativos
  const raw = parseInt(lowBits, 2);
  const index = raw % M;
  return {
    index,
    detail: `h(${key}): ${key}₁₀ = ${bin}₂; ${b} bits bajos = ${lowBits}₂ = ${raw}; ${raw} mod ${M} = ${index}`,
    binary: { full: bin, bits: b, lowBits },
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

  if (strategy === "nested") {
    const cap = table.nestedCap || 4;
    const sub = buckets[home] || []; // array de claves (ranuras + overflow)
    const slot = sub.length;
    const isOverflow = slot >= cap; // pasa a la zona de desborde (derecha)
    const collided = sub.length > 0;
    steps.push({
      probe: home, home,
      placed: home,
      chainPos: slot,
      collided: collided || isOverflow,
      overflow: isOverflow,
      hashDetail: detail,
      message: isOverflow
        ? `El sub-arreglo de la cubeta ${home} está lleno (capacidad ${cap}): colisión. ${key} va a la zona de desborde (derecha).`
        : collided
        ? `La cubeta ${home} ya tiene ${sub.length} elemento(s): colisión. Guardamos ${key} en la ranura ${slot}.`
        : `La cubeta ${home} está libre. Guardamos ${key} en la ranura 0.`,
    });
    return { steps, result: { index: home, slot, collided: collided || isOverflow, overflow: isOverflow } };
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

  if (strategy === "chaining" || strategy === "nested") {
    const list = buckets[home] || [];
    const contName = strategy === "nested" ? "sub-arreglo" : "lista";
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
          ? `Encontrado ${key} en la cubeta ${home}, ranura ${j} del ${contName}.`
          : `Ranura ${j} de la cubeta ${home} tiene ${list[j]}, no coincide. Seguimos en el ${contName}.`,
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
      message: `${key} no está en el ${contName} de la cubeta ${home}.`,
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
  if (strategy === "chaining" || strategy === "nested") {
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

  if (strategy === "chaining" || strategy === "nested") {
    const list = buckets[home] || [];
    const contName = strategy === "nested" ? "sub-arreglo" : "lista";
    for (let j = 0; j < list.length; j++) {
      const match = list[j] === key;
      steps.push({
        probe: home, home, placed: null, chainPos: j,
        collided: false,
        deleting: match ? home : null, // rojo: nodo que se va a eliminar
        hashDetail: detail,
        message: match
          ? `Encontrado ${key} en la cubeta ${home}, ranura ${j}. Lo eliminamos y los siguientes se corren.`
          : `Ranura ${j} tiene ${list[j]}, no coincide. Seguimos recorriendo el ${contName}.`,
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
      message: `${key} no está en el ${contName} de la cubeta ${home}.`,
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

// ---------- Secuencia de tamaños para rehashing dinámico ----------
//
// Dos modos de crecimiento a partir de una base (M inicial):
//  - "total":   se duplica cada paso:           base, 2·base, 4·base, ...
//  - "partial": se duplica cada DOS pasos:      base, ×1.5, ×2, ×3, ×4, ×6, ×8
//               (p. ej. base 2 => 2, 3, 4, 6, 8, 12, 16, ...). Cada 2 pasos el
//               tamaño se duplica.
//
// Se generan como una lista creciente de enteros a partir de `base`.

export function sizeSequence(base, mode, maxVal = 4096) {
  const seq = [base];
  if (mode === "total") {
    let v = base;
    while (v * 2 <= maxVal) {
      v *= 2;
      seq.push(v);
    }
    return seq;
  }
  // partial: multiplicadores alternados ×1.5, ×(4/3) que cada 2 pasos duplican.
  // Para mantener enteros, generamos desde base como: base, base*3/2, base*2,
  // base*3, base*4, base*6, base*8 ... = base * {1, 1.5, 2, 3, 4, 6, 8, 12, 16}
  const factors = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64];
  const out = [];
  for (const f of factors) {
    const v = Math.round(base * f);
    if (v <= maxVal && (out.length === 0 || v > out[out.length - 1])) out.push(v);
  }
  return out;
}

// Devuelve el siguiente tamaño (mayor) de la secuencia, o el mismo si no hay.
export function nextSize(M, base, mode) {
  const seq = sizeSequence(base, mode);
  for (const v of seq) if (v > M) return v;
  return M;
}

// Devuelve el tamaño anterior (menor) de la secuencia, o el mismo si no hay.
export function prevSize(M, base, mode) {
  const seq = sizeSequence(base, mode);
  let prev = M;
  for (const v of seq) {
    if (v < M) prev = v;
    else break;
  }
  return prev;
}

// ¿M pertenece a la secuencia generada desde `base` en ese modo?
export function inSequence(M, base, mode) {
  return sizeSequence(base, mode).includes(M);
}

/**
 * Reinserta (rehash) todas las claves de una tabla anidada en otra de tamaño
 * newM, respetando la función hash. Devuelve los buckets nuevos.
 * Las claves se reinsertan en orden de aparición (ranuras y overflow incluidos).
 */
export function rehashNested(buckets, newM, fn, nestedCap) {
  const fresh = Array.from({ length: newM }, () => []);
  const all = [];
  for (const sub of buckets) if (sub) for (const k of sub) all.push(k);
  for (const k of all) {
    const { index } = computeHash(k, newM, fn);
    fresh[index].push(k); // se permite overflow (sin tope) al rehashear
  }
  return fresh;
}
