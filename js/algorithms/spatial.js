/**
 * spatial.js — Métodos espaciales elementales para puntos 2D:
 *   1. Método de la REJILLA (grid): el plano se divide en una cuadrícula de
 *      celdas; cada punto cae en la celda (cx, cy) según sus coordenadas.
 *      Insertar/buscar se reduce a calcular la celda y revisar su contenido.
 *   2. Árbol 2D (k-d tree con k=2): árbol binario que alterna la dimensión de
 *      comparación por nivel (x en niveles pares, y en impares).
 *
 * Coordenadas enteras en un plano [0, SIZE).  Un "paso" describe qué resaltar.
 */

export const SIZE = 16; // el plano va de 0..15 en x e y

// ---------- Método de la rejilla ----------

// cellSize = lado de cada celda. Nº de celdas por eje = ceil(SIZE / cellSize).
export function cellOf(x, y, cellSize) {
  return { cx: Math.floor(x / cellSize), cy: Math.floor(y / cellSize) };
}
export function gridDim(cellSize) {
  return Math.ceil(SIZE / cellSize);
}

// Inserta un punto en la rejilla (map de "cx,cy" -> array de puntos).
export function gridInsertSteps(grid, x, y, cellSize) {
  const steps = [];
  const { cx, cy } = cellOf(x, y, cellSize);
  const key = `${cx},${cy}`;
  const cell = grid[key] || [];
  const dup = cell.some((p) => p.x === x && p.y === y);
  steps.push({
    point: { x, y }, cell: { cx, cy }, found: dup,
    message: dup
      ? `El punto (${x}, ${y}) ya está en la celda [${cx}, ${cy}]: no se permite repetir.`
      : `El punto (${x}, ${y}) cae en la celda [${cx}, ${cy}] (x÷${cellSize}=${cx}, y÷${cellSize}=${cy}). Lo guardamos ahí.`,
  });
  return { steps, result: { cx, cy, key, duplicate: dup } };
}

export function gridSearchSteps(grid, x, y, cellSize) {
  const steps = [];
  const { cx, cy } = cellOf(x, y, cellSize);
  const key = `${cx},${cy}`;
  const cell = grid[key] || [];
  steps.push({
    point: { x, y }, cell: { cx, cy }, found: false,
    message: `Buscar (${x}, ${y}): su celda es [${cx}, ${cy}]. Revisamos solo esa celda.`,
  });
  for (let i = 0; i < cell.length; i++) {
    const p = cell[i];
    const match = p.x === x && p.y === y;
    steps.push({
      point: { x, y }, cell: { cx, cy }, probePoint: p, found: match,
      message: match
        ? `Encontrado (${x}, ${y}) en la celda [${cx}, ${cy}].`
        : `(${p.x}, ${p.y}) ≠ (${x}, ${y}): seguimos en la celda.`,
    });
    if (match) return { steps, result: { found: true } };
  }
  steps.push({
    point: { x, y }, cell: { cx, cy }, found: false,
    message: `La celda [${cx}, ${cy}] no contiene (${x}, ${y}): no está.`,
  });
  return { steps, result: { found: false } };
}

// ---------- Árbol 2D (k-d tree, k=2) ----------

let idCounter = 0;
const newId = () => ++idCounter;
const makeKd = (x, y) => ({ id: newId(), x, y, left: null, right: null });

export function kdCloneTree(n) {
  if (!n) return null;
  return { id: n.id, x: n.x, y: n.y, left: kdCloneTree(n.left), right: kdCloneTree(n.right) };
}

export function kdInsert(root, x, y) {
  if (!root) return makeKd(x, y);
  let node = root;
  let depth = 0;
  while (true) {
    if (node.x === x && node.y === y) return root; // duplicado
    const axis = depth % 2; // 0 = x, 1 = y
    const cmp = axis === 0 ? x - node.x : y - node.y;
    const dir = cmp < 0 ? "left" : "right";
    if (!node[dir]) {
      node[dir] = makeKd(x, y);
      return root;
    }
    node = node[dir];
    depth++;
  }
}

export function kdInsertSteps(root, x, y) {
  const steps = [];
  if (!root) {
    steps.push({ nodeId: null, found: false, message: `Insertar (${x}, ${y}): árbol vacío. Será la raíz (compara por X).` });
    return { steps, result: { makeRoot: true } };
  }
  let node = root;
  let depth = 0;
  const path = [];
  while (true) {
    path.push(node.id);
    if (node.x === x && node.y === y) {
      steps.push({ nodeId: node.id, found: true, path: [...path], message: `(${x}, ${y}) ya existe: no se permite repetir.` });
      return { steps, result: { duplicate: true } };
    }
    const axis = depth % 2;
    const axisName = axis === 0 ? "X" : "Y";
    const a = axis === 0 ? x : y;
    const b = axis === 0 ? node.x : node.y;
    const dir = a < b ? "left" : "right";
    steps.push({
      nodeId: node.id, axis, found: false, path: [...path],
      message: `Nivel ${depth} compara por ${axisName}: ${a} ${a < b ? "<" : "≥"} ${b} (nodo (${node.x},${node.y})) → ${dir === "left" ? "izquierda" : "derecha"}.`,
    });
    if (!node[dir]) {
      steps.push({
        nodeId: node.id, axis, found: false, path: [...path],
        message: `${dir === "left" ? "Izquierda" : "Derecha"} libre: colocamos (${x}, ${y}).`,
      });
      return { steps, result: { done: true } };
    }
    node = node[dir];
    depth++;
  }
}

export function kdSearchSteps(root, x, y) {
  const steps = [];
  let node = root;
  let depth = 0;
  const path = [];
  if (!root) {
    steps.push({ nodeId: null, found: false, message: `Árbol vacío: (${x}, ${y}) no está.` });
    return { steps, result: { found: false } };
  }
  while (node) {
    path.push(node.id);
    if (node.x === x && node.y === y) {
      steps.push({ nodeId: node.id, found: true, path: [...path], message: `¡Encontrado! (${x}, ${y}) en el nivel ${depth}.` });
      return { steps, result: { found: true, nodeId: node.id } };
    }
    const axis = depth % 2;
    const axisName = axis === 0 ? "X" : "Y";
    const a = axis === 0 ? x : y;
    const b = axis === 0 ? node.x : node.y;
    const dir = a < b ? "left" : "right";
    steps.push({
      nodeId: node.id, axis, found: false, path: [...path],
      message: `Nivel ${depth} por ${axisName}: ${a} ${a < b ? "<" : "≥"} ${b} → ${dir === "left" ? "izquierda" : "derecha"}.`,
    });
    node = node[dir];
    depth++;
  }
  steps.push({ nodeId: null, found: false, path: [...path], message: `Enlace vacío: (${x}, ${y}) no está.` });
  return { steps, result: { found: false } };
}

// Borra reinsertando (como en el DST) para conservar la estructura k-d.
export function kdDeleteSteps(root, x, y) {
  const steps = [];
  let node = root;
  let depth = 0;
  const path = [];
  if (!root) {
    steps.push({ nodeId: null, found: false, message: `Árbol vacío: nada que eliminar.` });
    return { steps, result: { found: false } };
  }
  while (node) {
    path.push(node.id);
    if (node.x === x && node.y === y) {
      steps.push({ nodeId: node.id, found: true, deleting: node.id, path: [...path], message: `Encontrado (${x}, ${y}). Se elimina y se reinsertan los puntos de su subárbol.` });
      return { steps, result: { found: true } };
    }
    const axis = depth % 2;
    const a = axis === 0 ? x : y;
    const b = axis === 0 ? node.x : node.y;
    const dir = a < b ? "left" : "right";
    steps.push({ nodeId: node.id, axis, found: false, path: [...path], message: `Nivel ${depth} por ${axis === 0 ? "X" : "Y"} → ${dir === "left" ? "izquierda" : "derecha"}.` });
    node = node[dir];
    depth++;
  }
  steps.push({ nodeId: null, found: false, path: [...path], message: `(${x}, ${y}) no está: nada que eliminar.` });
  return { steps, result: { found: false } };
}

export function kdCollect(root) {
  const out = [];
  (function walk(n) { if (!n) return; out.push({ x: n.x, y: n.y }); walk(n.left); walk(n.right); })(root);
  return out;
}

export function kdDelete(root, x, y) {
  const pts = kdCollect(root).filter((p) => !(p.x === x && p.y === y));
  let fresh = null;
  for (const p of pts) fresh = kdInsert(fresh, p.x, p.y);
  return fresh;
}

export function kdCount(root) {
  if (!root) return 0;
  return 1 + kdCount(root.left) + kdCount(root.right);
}
export function kdHeight(root) {
  if (!root) return 0;
  return 1 + Math.max(kdHeight(root.left), kdHeight(root.right));
}
