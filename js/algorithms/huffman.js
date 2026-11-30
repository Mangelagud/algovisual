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

function leaf(symbol, freq) {
  return { id: newId(), symbol, freq, left: null, right: null };
}
function internal(a, b) {
  return { id: newId(), symbol: null, freq: a.freq + b.freq, left: a, right: b };
}

function clone(n) {
  if (!n) return null;
  return { id: n.id, symbol: n.symbol, freq: n.freq, left: clone(n.left), right: clone(n.right) };
}

// Calcula frecuencias de un texto. Devuelve [{symbol, freq}] ordenado por símbolo.
export function frequenciesOf(text) {
  const map = new Map();
  for (const ch of text) map.set(ch, (map.get(ch) || 0) + 1);
  return [...map.entries()]
    .map(([symbol, freq]) => ({ symbol, freq }))
    .sort((a, b) => (a.symbol < b.symbol ? -1 : 1));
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
  if (!freqs || freqs.length === 0) {
    return { steps: [{ forest: [], message: "No hay símbolos." }], root: null, codes: {} };
  }

  // Lista de nodos (bosque). Empezamos con una hoja por símbolo.
  let forest = freqs.map((f) => leaf(f.symbol, f.freq));

  steps.push({
    forest: forest.map(clone),
    message: `Inicio: ${forest.length} nodo(s) hoja, uno por símbolo, con su frecuencia.`,
  });

  // Caso especial: un solo símbolo → un árbol de un nodo (código "0").
  if (forest.length === 1) {
    const root = forest[0];
    steps.push({ forest: [clone(root)], message: `Solo hay un símbolo. El árbol es una única hoja.` });
    return { steps, root, codes: computeCodes(root) };
  }

  while (forest.length > 1) {
    // Ordenar por frecuencia (y símbolo para desempatar de forma estable).
    forest.sort((a, b) => a.freq - b.freq || nodeKey(a).localeCompare(nodeKey(b)));
    const a = forest[0];
    const b = forest[1];

    steps.push({
      forest: forest.map(clone),
      pickedIds: [a.id, b.id],
      message: `Tomamos los dos de menor frecuencia: ${label(a)} (${a.freq}) y ${label(b)} (${b.freq}).`,
    });

    const merged = internal(a, b);
    forest = [merged, ...forest.slice(2)];

    steps.push({
      forest: forest.map(clone),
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
  return { steps, root, codes };
}

// Clave para ordenar/representar un nodo (primer símbolo de su subárbol).
function nodeKey(n) {
  if (n.symbol !== null) return n.symbol;
  return nodeKey(n.left);
}
function label(n) {
  return n.symbol !== null ? `'${showSymbol(n.symbol)}'` : `(${n.freq})`;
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
