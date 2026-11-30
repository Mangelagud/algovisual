/**
 * indexTable.js — Tablas de índices (simple y multinivel) que generan pasos.
 *
 * Idea: los datos están en un ÁREA DE DATOS ordenada por clave. Una TABLA ÍNDICE
 * (más pequeña) guarda pares (clave → posición) para acelerar la búsqueda.
 *
 *  - Índice SIMPLE (denso o disperso): aquí usamos un índice DISPERSO
 *    (sparse): una entrada por bloque de datos, apuntando al inicio del bloque.
 *    La búsqueda localiza el bloque por el índice y luego hace una búsqueda
 *    secuencial dentro del bloque.
 *
 *  - Índice MULTINIVEL: un índice de nivel superior apunta a bloques del índice
 *    de primer nivel, que a su vez apuntan a los bloques de datos. Reduce los
 *    accesos cuando el índice de primer nivel es grande.
 *
 * Un "paso": { area, idx, message } donde `area` es "index"|"index2"|"data".
 */

// Construye un índice disperso: una entrada por bloque de `blockSize` datos.
// data: array ordenado de claves. Devuelve [{key, pos}] (pos = inicio del bloque).
export function buildSparseIndex(data, blockSize) {
  const index = [];
  for (let i = 0; i < data.length; i += blockSize) {
    index.push({ key: data[i], pos: i });
  }
  return index;
}

// Construye un índice de 2º nivel sobre el índice de 1º nivel.
export function buildSecondLevel(index, blockSize) {
  const lvl2 = [];
  for (let i = 0; i < index.length; i += blockSize) {
    lvl2.push({ key: index[i].key, pos: i });
  }
  return lvl2;
}

/**
 * Búsqueda con índice SIMPLE (disperso).
 * 1) Recorre el índice para hallar el último bloque cuyo primer clave ≤ target.
 * 2) Busca secuencialmente dentro de ese bloque en el área de datos.
 */
export function searchSimple(data, index, blockSize, target) {
  const steps = [];
  let accesses = 0;

  steps.push({ area: "index", idx: null, message: `Buscar ${target}: recorremos la tabla índice.` });

  // Localizar bloque candidato.
  let block = -1;
  for (let i = 0; i < index.length; i++) {
    accesses++;
    steps.push({
      area: "index", idx: i, accesses,
      message: `Índice[${i}] = clave ${index[i].key} (→ dato ${index[i].pos}). ¿${index[i].key} ≤ ${target}?`,
    });
    if (index[i].key <= target) block = i;
    else break;
  }

  if (block === -1) {
    steps.push({ area: "index", idx: null, accesses, message: `${target} es menor que la primera clave: no está.` });
    return { steps, result: { found: false, accesses } };
  }

  const start = index[block].pos;
  const end = Math.min(start + blockSize, data.length);
  steps.push({
    area: "index", idx: block, accesses,
    message: `El bloque ${block} (datos ${start}..${end - 1}) puede contener ${target}. Entramos al área de datos.`,
  });

  for (let i = start; i < end; i++) {
    accesses++;
    const match = data[i] === target;
    steps.push({
      area: "data", idx: i, accesses,
      message: match
        ? `Dato[${i}] = ${data[i]} = ${target}. ¡Encontrado! Accesos: ${accesses}.`
        : `Dato[${i}] = ${data[i]} ≠ ${target}. Seguimos en el bloque.`,
    });
    if (match) return { steps, result: { found: true, pos: i, accesses } };
    if (data[i] > target) break; // ordenado: ya pasamos
  }
  steps.push({ area: "data", idx: null, accesses, message: `${target} no está en el bloque. Accesos: ${accesses}.` });
  return { steps, result: { found: false, accesses } };
}

/**
 * Búsqueda con índice MULTINIVEL (2 niveles).
 * 1) Índice de 2º nivel → bloque del índice de 1º nivel.
 * 2) Índice de 1º nivel → bloque de datos.
 * 3) Búsqueda secuencial en el bloque de datos.
 */
export function searchMultilevel(data, index, lvl2, blockSize, target) {
  const steps = [];
  let accesses = 0;

  steps.push({ area: "index2", idx: null, message: `Buscar ${target}: empezamos por el índice de 2º nivel.` });

  // Nivel 2: hallar el bloque del índice de 1er nivel.
  let b2 = -1;
  for (let i = 0; i < lvl2.length; i++) {
    accesses++;
    steps.push({
      area: "index2", idx: i, accesses,
      message: `Índice2[${i}] = clave ${lvl2[i].key} (→ índice1 ${lvl2[i].pos}). ¿${lvl2[i].key} ≤ ${target}?`,
    });
    if (lvl2[i].key <= target) b2 = i;
    else break;
  }
  if (b2 === -1) {
    steps.push({ area: "index2", idx: null, accesses, message: `${target} es menor que todo: no está.` });
    return { steps, result: { found: false, accesses } };
  }

  // Nivel 1: dentro del bloque indicado por el nivel 2.
  const s1 = lvl2[b2].pos;
  const e1 = Math.min(s1 + blockSize, index.length);
  steps.push({ area: "index2", idx: b2, accesses, message: `Vamos al bloque ${b2} del índice de 1er nivel (entradas ${s1}..${e1 - 1}).` });

  let b1 = -1;
  for (let i = s1; i < e1; i++) {
    accesses++;
    steps.push({
      area: "index", idx: i, accesses,
      message: `Índice1[${i}] = clave ${index[i].key} (→ dato ${index[i].pos}). ¿${index[i].key} ≤ ${target}?`,
    });
    if (index[i].key <= target) b1 = i;
    else break;
  }
  if (b1 === -1) {
    steps.push({ area: "index", idx: null, accesses, message: `No hay bloque de datos candidato: ${target} no está.` });
    return { steps, result: { found: false, accesses } };
  }

  // Datos.
  const start = index[b1].pos;
  const end = Math.min(start + blockSize, data.length);
  steps.push({ area: "index", idx: b1, accesses, message: `Bloque de datos ${start}..${end - 1}. Entramos al área de datos.` });

  for (let i = start; i < end; i++) {
    accesses++;
    const match = data[i] === target;
    steps.push({
      area: "data", idx: i, accesses,
      message: match
        ? `Dato[${i}] = ${data[i]} = ${target}. ¡Encontrado! Accesos: ${accesses}.`
        : `Dato[${i}] = ${data[i]} ≠ ${target}. Seguimos.`,
    });
    if (match) return { steps, result: { found: true, pos: i, accesses } };
    if (data[i] > target) break;
  }
  steps.push({ area: "data", idx: null, accesses, message: `${target} no está. Accesos: ${accesses}.` });
  return { steps, result: { found: false, accesses } };
}
