/**
 * indexTable.js — Índices para archivos (primario/secundario, denso/disperso,
 * multinivel) que generan pasos para visualizar y cuentan ACCESOS A DISCO.
 *
 * Modelo de disco: el archivo de datos y el índice se guardan en BLOQUES de
 * `blockSize` registros. Leer un bloque = 1 acceso a disco. La búsqueda dentro
 * del índice (ordenado) es BINARIA, contando 1 acceso por bloque de índice que
 * toca.
 *
 * Tipos:
 *  - Índice PRIMARIO: sobre el campo de ordenación. El archivo está ORDENADO,
 *    así que basta un índice DISPERSO (una entrada por bloque de datos).
 *  - Índice SECUNDARIO: sobre un campo NO de ordenación. El archivo NO está
 *    ordenado por él, así que el índice debe ser DENSO (una entrada por
 *    registro), ordenado por el campo, apuntando a la posición real del dato.
 *  - DENSO vs DISPERSO: entradas por registro vs. por bloque.
 *  - MULTINIVEL: un índice sobre el índice de 1er nivel.
 *
 * Un "paso": { area, idx, accesses, message } con area "index"|"index2"|"data".
 */

// ---------- Construcción de índices ----------

// Índice DISPERSO: una entrada por bloque de datos (requiere datos ordenados).
export function buildSparseIndex(data, blockSize) {
  const index = [];
  for (let i = 0; i < data.length; i += blockSize) {
    index.push({ key: data[i], pos: i });
  }
  return index;
}

// Índice DENSO: una entrada por registro (clave → posición). Ordenado por clave.
export function buildDenseIndex(data) {
  return data.map((key, pos) => ({ key, pos })).sort((a, b) => a.key - b.key);
}

// Índice SECUNDARIO: el archivo de datos NO está ordenado por el campo. El
// índice es denso y ordenado por la clave, apuntando a la posición real.
// (La construcción es igual a un índice denso; lo separamos por claridad.)
export function buildSecondaryIndex(data) {
  return buildDenseIndex(data);
}

// Índice de 2º nivel sobre el índice de 1er nivel (disperso).
export function buildSecondLevel(index, blockSize) {
  const lvl2 = [];
  for (let i = 0; i < index.length; i += blockSize) {
    lvl2.push({ key: index[i].key, pos: i });
  }
  return lvl2;
}

// Nº de bloques que ocupa un array de `n` entradas con bloques de `blockSize`.
export function blocksFor(n, blockSize) {
  return Math.ceil(n / blockSize);
}

// ---------- Búsqueda binaria sobre un índice (cuenta accesos a bloque) ----------
// Devuelve { entryIdx, steps } donde entryIdx es la mejor coincidencia (índice
// de la entrada con key ≤ target más a la derecha, o la exacta si existe).
// Cada comparación toca el bloque donde cae esa entrada: contamos un acceso por
// cada bloque DISTINTO visitado.
function binaryOnIndex(index, blockSize, target, area, steps, accRef, label) {
  let lo = 0, hi = index.length - 1, best = -1;
  const visitedBlocks = new Set();
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const block = Math.floor(mid / blockSize);
    if (!visitedBlocks.has(block)) { visitedBlocks.add(block); accRef.n++; }
    steps.push({
      area, idx: mid, accesses: accRef.n,
      message: `Búsqueda binaria en ${label}: [${mid}] = ${index[mid].key} (bloque ${block}). ¿${index[mid].key} ≤ ${target}?`,
    });
    if (index[mid].key === target) { best = mid; break; }
    if (index[mid].key < target) { best = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  return best;
}

// ---------- PRIMARIO DISPERSO (un nivel) ----------
export function searchSparse(data, index, blockSize, target) {
  const steps = [];
  const acc = { n: 0 };
  steps.push({ area: "index", idx: null, message: `Buscar ${target}: búsqueda binaria en el índice disperso (${index.length} entradas, ${blocksFor(index.length, blockSize)} bloques).` });

  const e = binaryOnIndex(index, blockSize, target, "index", steps, acc, "el índice");
  if (e === -1) {
    steps.push({ area: "index", idx: null, accesses: acc.n, message: `${target} es menor que la primera clave: no está. Accesos a disco: ${acc.n}.` });
    return { steps, result: { found: false, accesses: acc.n } };
  }

  const start = index[e].pos;
  const end = Math.min(start + blockSize, data.length);
  acc.n++; // leer el bloque de datos
  steps.push({ area: "index", idx: e, accesses: acc.n, message: `Entrada [${e}] apunta al bloque de datos ${start}..${end - 1}. Leemos ese bloque (1 acceso).` });

  for (let i = start; i < end; i++) {
    const match = data[i] === target;
    steps.push({
      area: "data", idx: i, accesses: acc.n,
      message: match
        ? `Dato[${i}] = ${data[i]} = ${target}. ¡Encontrado! Accesos a disco: ${acc.n}.`
        : `Dato[${i}] = ${data[i]} ≠ ${target} (dentro del bloque ya leído).`,
    });
    if (match) return { steps, result: { found: true, pos: i, accesses: acc.n } };
    if (data[i] > target) break;
  }
  steps.push({ area: "data", idx: null, accesses: acc.n, message: `${target} no está en el bloque. Accesos a disco: ${acc.n}.` });
  return { steps, result: { found: false, accesses: acc.n } };
}

// ---------- DENSO / SECUNDARIO (un nivel) ----------
// Índice denso ordenado: búsqueda binaria localiza la entrada EXACTA; luego se
// lee el bloque de datos de la posición apuntada (1 acceso). En secundario esa
// posición puede estar en cualquier parte (datos desordenados).
export function searchDense(data, index, blockSize, target, secondary = false) {
  const steps = [];
  const acc = { n: 0 };
  const tipo = secondary ? "secundario (denso)" : "denso";
  steps.push({ area: "index", idx: null, message: `Buscar ${target}: búsqueda binaria en el índice ${tipo} (${index.length} entradas).` });

  // Binaria buscando coincidencia exacta.
  let lo = 0, hi = index.length - 1, found = -1;
  const visited = new Set();
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const block = Math.floor(mid / blockSize);
    if (!visited.has(block)) { visited.add(block); acc.n++; }
    const k = index[mid].key;
    steps.push({ area: "index", idx: mid, accesses: acc.n, message: `Índice[${mid}] = ${k} (bloque ${block}). ¿${k} = ${target}?` });
    if (k === target) { found = mid; break; }
    if (k < target) lo = mid + 1; else hi = mid - 1;
  }

  if (found === -1) {
    steps.push({ area: "index", idx: null, accesses: acc.n, message: `${target} no está en el índice. Accesos a disco: ${acc.n}.` });
    return { steps, result: { found: false, accesses: acc.n } };
  }

  const pos = index[found].pos;
  acc.n++; // leer el bloque de datos que contiene esa posición
  const block = Math.floor(pos / blockSize);
  steps.push({ area: "index", idx: found, accesses: acc.n, message: `Entrada encontrada → posición ${pos} (bloque de datos ${block}). Leemos ese bloque (1 acceso).` });
  steps.push({ area: "data", idx: pos, accesses: acc.n, found: true, message: `Dato en la posición ${pos} = ${data[pos]}. ¡Encontrado! Accesos a disco: ${acc.n}.` });
  return { steps, result: { found: true, pos, accesses: acc.n } };
}

// ---------- MULTINIVEL (primario disperso de 2 niveles) ----------
export function searchMultilevel(data, index, lvl2, blockSize, target) {
  const steps = [];
  const acc = { n: 0 };
  steps.push({ area: "index2", idx: null, message: `Buscar ${target}: búsqueda binaria en el índice de 2º nivel (${lvl2.length} entradas).` });

  const e2 = binaryOnIndex(lvl2, blockSize, target, "index2", steps, acc, "el índice 2º");
  if (e2 === -1) {
    steps.push({ area: "index2", idx: null, accesses: acc.n, message: `${target} es menor que todo: no está. Accesos: ${acc.n}.` });
    return { steps, result: { found: false, accesses: acc.n } };
  }

  // El 2º nivel acota un bloque del índice de 1er nivel.
  const s1 = lvl2[e2].pos;
  const e1end = Math.min(s1 + blockSize, index.length);
  acc.n++; // leer el bloque del índice de 1er nivel
  steps.push({ area: "index2", idx: e2, accesses: acc.n, message: `El 2º nivel apunta al bloque del índice 1º: entradas ${s1}..${e1end - 1} (1 acceso).` });

  let e1 = -1;
  for (let i = s1; i < e1end; i++) {
    steps.push({ area: "index", idx: i, accesses: acc.n, message: `Índice1[${i}] = ${index[i].key}. ¿${index[i].key} ≤ ${target}?` });
    if (index[i].key <= target) e1 = i; else break;
  }
  if (e1 === -1) {
    steps.push({ area: "index", idx: null, accesses: acc.n, message: `No hay bloque candidato: ${target} no está. Accesos: ${acc.n}.` });
    return { steps, result: { found: false, accesses: acc.n } };
  }

  const start = index[e1].pos;
  const end = Math.min(start + blockSize, data.length);
  acc.n++; // leer el bloque de datos
  steps.push({ area: "index", idx: e1, accesses: acc.n, message: `Bloque de datos ${start}..${end - 1}. Lo leemos (1 acceso).` });

  for (let i = start; i < end; i++) {
    const match = data[i] === target;
    steps.push({
      area: "data", idx: i, accesses: acc.n,
      message: match ? `Dato[${i}] = ${data[i]} = ${target}. ¡Encontrado! Accesos a disco: ${acc.n}.` : `Dato[${i}] = ${data[i]} ≠ ${target}.`,
    });
    if (match) return { steps, result: { found: true, pos: i, accesses: acc.n } };
    if (data[i] > target) break;
  }
  steps.push({ area: "data", idx: null, accesses: acc.n, message: `${target} no está. Accesos: ${acc.n}.` });
  return { steps, result: { found: false, accesses: acc.n } };
}

// ---------- Cálculo teórico de accesos a disco ----------
// Devuelve una descripción de los accesos a disco (peor caso) para cada caso.
export function diskStats({ n, blockSize, indexEntries, lvl2Entries, kind, density, levels }) {
  const idxBlocks = blocksFor(indexEntries, blockSize);
  const rows = [];
  if (levels === "multinivel") {
    const l2Blocks = blocksFor(lvl2Entries, blockSize);
    rows.push(["Búsqueda binaria índice 2º", `⌈log₂(${l2Blocks})⌉ = ${Math.ceil(Math.log2(Math.max(1, l2Blocks)))}`]);
    rows.push(["Leer bloque índice 1º", "1"]);
    rows.push(["Leer bloque de datos", "1"]);
    const total = Math.ceil(Math.log2(Math.max(1, l2Blocks))) + 2;
    rows.push(["<strong>Total (peor)</strong>", `<strong>${total}</strong> accesos`]);
    return { rows, formula: "⌈log₂(bloques 2º)⌉ + 2" };
  }
  // Un nivel.
  const binBlocks = Math.ceil(Math.log2(Math.max(1, idxBlocks)));
  rows.push([`Búsqueda binaria índice (${idxBlocks} bloques)`, `⌈log₂(${idxBlocks})⌉ = ${binBlocks}`]);
  rows.push(["Leer bloque de datos", "1"]);
  rows.push(["<strong>Total (peor)</strong>", `<strong>${binBlocks + 1}</strong> accesos`]);
  return { rows, formula: "⌈log₂(bloques de índice)⌉ + 1" };
}
