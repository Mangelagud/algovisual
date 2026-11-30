/**
 * huffman.js — Construcción del árbol de Huffman que genera "pasos".
 *
 * Algoritmo:
 *  1. Partir de un nodo HOJA por cada símbolo, con su frecuencia.
 *  2. Mientras quede más de un nodo en la lista:
 *     - tomar los DOS de menor frecuencia,
 *     - crear un nodo interno cuyo peso es la suma, con esos dos como hijos,
 *     - devolver el nuevo nodo a la lista.
 *  3. El último nodo es la raíz. Los códigos se obtienen recorriendo el árbol
 *     (0 = izquierda, 1 = derecha).
 *
 * Nodo: { id, symbol: string|null, freq, left, right }
 *   - hoja: symbol != null; interno: symbol = null.
 *
 * Un "paso": { forest: [...], mergedId, pickedIds: [a,b], message }
 *   `forest` es un snapshot de los árboles actuales de la lista (para dibujar).
 */

let idCounter = 0;
const newId = () => ++idCounter;

// `order` define el desempate a igual frecuencia: menor `order` = va primero.
// Las hojas reciben el orden de primera aparición en el texto; los nodos
// internos reciben un orden creciente, así a igual frecuencia quedan DESPUÉS
// de las hojas (y de los internos creados antes).
function leaf(symbol, freq, order) {
  return { id: newId(), symbol, freq, order, left: null, right: null };
}
function internal(a, b, order) {
  return { id: newId(), symbol: null, freq: a.freq + b.freq, order, left: a, right: b };
}

function clone(n) {
  if (!n) return null;
  return { id: n.id, symbol: n.symbol, freq: n.freq, order: n.order, left: clone(n.left), right: clone(n.right) };
}

// Calcula frecuencias de un texto. Devuelve [{symbol, freq, order}] en ORDEN DE
// APARICIÓN en el texto (no alfabético), que es lo que usa el desempate.
export function frequenciesOf(text) {
  const map = new Map();
  let order = 0;
  for (const ch of text) {
    if (!map.has(ch)) map.set(ch, { symbol: ch, freq: 0, order: order++ });
    map.get(ch).freq++;
  }
  return [...map.values()];
}

// Muestra legible de un símbolo (espacios y saltos visibles).
export function showSymbol(s) {
  if (s === " ") return "␣";
  if (s === "\n") return "⏎";
  if (s === "\t") return "⇥";
  return s;
}

/**
 * Construye el árbol de Huffman y devuelve { steps, root, codes }.
 * @param {Array<{symbol,freq}>} freqs
 */
export function buildSteps(freqs) {
  const steps = [];
  const merges = []; // secuencia de fusiones para la tabla paso a paso
  if (!freqs || freqs.length === 0) {
    return { steps: [{ forest: [], message: "No hay símbolos." }], root: null, codes: {}, merges };
  }

  // Lista de nodos (bosque). Una hoja por símbolo, con su orden de aparición.
  let forest = freqs.map((f) => leaf(f.symbol, f.freq, f.order));
  // Los internos reciben un orden creciente a partir del mayor orden de hoja,
  // para que a igual frecuencia queden DESPUÉS de las hojas.
  let nextOrder = freqs.length ? Math.max(...freqs.map((f) => f.order)) + 1 : 0;

  // Criterio de orden: menor frecuencia primero; a igual frecuencia, menor
  // orden de aparición primero (hojas por su posición en el texto; internos
  // después, según el momento en que se crearon).
  const cmp = (a, b) => a.freq - b.freq || a.order - b.order;

  steps.push({
    forest: [...forest].sort(cmp).map(clone),
    message: `Inicio: ${forest.length} nodo(s) hoja, uno por símbolo, ordenados por frecuencia y aparición.`,
  });

  // Caso especial: un solo símbolo → un árbol de un nodo (código "0").
  if (forest.length === 1) {
    const root = forest[0];
    steps.push({ forest: [clone(root)], message: `Solo hay un símbolo. El árbol es una única hoja.` });
    return { steps, root, codes: computeCodes(root), merges };
  }

  while (forest.length > 1) {
    forest.sort(cmp);
    const a = forest[0];
    const b = forest[1];

    steps.push({
      forest: forest.map(clone),
      pickedIds: [a.id, b.id],
      message: `Tomamos los dos de menor frecuencia: ${label(a)} (${a.freq}) y ${label(b)} (${b.freq}).`,
    });

    // `a` queda a la izquierda (0) y `b` a la derecha (1): a tiene menor orden.
    const merged = internal(a, b, nextOrder++);
    // Registrar la fusión para la tabla paso a paso (composición entre paréntesis).
    merges.push({
      left: composition(a),
      right: composition(b),
      leftFreq: a.freq,
      rightFreq: b.freq,
      result: composition(merged),
      freq: merged.freq,
    });
    forest = [...forest.slice(2), merged];

    steps.push({
      forest: [...forest].sort(cmp).map(clone),
      mergedId: merged.id,
      message: `Creamos un nodo interno de peso ${merged.freq} = ${a.freq} + ${b.freq}. Quedan ${forest.length} nodo(s).`,
    });
  }

  const root = forest[0];
  const codes = computeCodes(root);
  steps.push({
    forest: [clone(root)],
    mergedId: root.id,
    message: `Queda un solo árbol: es la raíz de Huffman. Los códigos ya están definidos.`,
  });
  return { steps, root, codes, merges };
}

function label(n) {
  return n.symbol !== null ? `'${showSymbol(n.symbol)}'` : `(${n.freq})`;
}

// Composición de un nodo como cadena: una hoja es su símbolo; un interno es la
// unión de sus hijos entre paréntesis, p. ej. (e+n) o ((e+n)+(a+s)).
export function composition(n) {
  if (!n) return "";
  if (n.symbol !== null && n.symbol !== undefined) return showSymbol(n.symbol);
  return `(${composition(n.left)}+${composition(n.right)})`;
}

// Recorre el árbol y asigna códigos binarios (0 izq, 1 der).
export function computeCodes(root) {
  const codes = {};
  if (!root) return codes;
  if (root.symbol !== null && !root.left && !root.right) {
    codes[root.symbol] = "0"; // un solo símbolo
    return codes;
  }
  (function walk(n, code) {
    if (!n) return;
    if (n.symbol !== null) { codes[n.symbol] = code || "0"; return; }
    walk(n.left, code + "0");
    walk(n.right, code + "1");
  })(root, "");
  return codes;
}

// Estadísticas de compresión: bits con Huffman vs. código fijo.
export function stats(freqs, codes) {
  const total = freqs.reduce((s, f) => s + f.freq, 0);
  const distinct = freqs.length;
  const fixedBits = Math.max(1, Math.ceil(Math.log2(distinct || 1)));
  const huffmanTotal = freqs.reduce((s, f) => s + f.freq * (codes[f.symbol] || "").length, 0);
  const fixedTotal = total * fixedBits;
  return {
    total,
    distinct,
    fixedBits,
    fixedTotal,
    huffmanTotal,
    saving: fixedTotal > 0 ? Math.round((1 - huffmanTotal / fixedTotal) * 100) : 0,
  };
}
