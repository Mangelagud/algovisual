/**
 * multiResidue.js — Búsqueda por residuos MÚLTIPLE: trie R-ario.
 *
 * En vez de ramificar por 1 bit (2 hijos, como el trie binario), se ramifica
 * por GRUPOS de r bits: cada nodo tiene 2^r hijos. Con r = 2 → 4 hijos por nodo
 * (cada "dígito" es un residuo de 2 bits: 00, 01, 10, 11).
 *
 * La clave se lee en grupos de r bits del más significativo al menos
 * significativo. El "dígito" de cada nivel es un número 0..2^r-1 que indica a
 * cuál de los hijos descender.
 *
 * Representación:
 *   node = { id, key: number|null, children: Array(radix) }
 *   - Las claves viven en las hojas (como en el trie por residuos simple).
 *   - Los internos solo ramifican (key = null).
 *
 * Un "paso": { nodeId, level, digit, found, deleting, snapshot, message }
 */

export function toBinary(key, width) {
  return (key >>> 0).toString(2).padStart(width, "0");
}

// Nº de grupos de r bits necesarios para `width` bits.
export function groupsCount(width, r) {
  return Math.ceil(width / r);
}

// Devuelve el "dígito" (grupo de r bits) en el nivel `level` (0 = grupo más
// significativo). Los bits se alinean a la izquierda en `width` bits.
export function digitAt(key, level, width, r) {
  const groups = groupsCount(width, r);
  const totalBits = groups * r; // ancho redondeado a múltiplo de r
  const shift = totalBits - r * (level + 1);
  const mask = (1 << r) - 1;
  return (key >> shift) & mask;
}

// Representación del grupo como cadena de r bits.
export function digitBits(digit, r) {
  return (digit >>> 0).toString(2).padStart(r, "0");
}

let idCounter = 0;
const newId = () => ++idCounter;

export function makeNode(key = null, radix = 4) {
  return { id: newId(), key, children: new Array(radix).fill(null) };
}

export function cloneTree(node, radix) {
  if (!node) return null;
  return {
    id: node.id,
    key: node.key,
    children: node.children.map((c) => cloneTree(c, radix)),
  };
}

const RADIX = (r) => 1 << r;

// ---------- Inserción con pasos (anima la división de prefijo) ----------
export function insertSteps(root, key, width, r, fmt = (x) => String(x)) {
  const radix = RADIX(r);
  const groups = groupsCount(width, r);
  const steps = [];
  const bin = toBinary(key, width);
  const K = fmt(key);

  if (!root) {
    steps.push({
      nodeId: null, level: null, digit: null, found: false,
      message: `Insertar ${K} (${bin}): árbol vacío. ${K} queda como hoja raíz.`,
    });
    return { steps, result: { makeLeafRoot: true } };
  }

  const work = cloneTree(root, radix);
  const byId = (n, id) => {
    if (!n) return null;
    if (n.id === id) return n;
    for (const c of n.children) {
      const f = byId(c, id);
      if (f) return f;
    }
    return null;
  };
  const snap = () => cloneTree(work, radix);
  let tempId = -1;
  const internal = () => ({ id: tempId--, key: null, children: new Array(radix).fill(null) });

  let node = root;
  let level = 0;
  const path = [];

  while (true) {
    path.push(node.id);
    if (node.key !== null && node.key !== undefined) {
      if (node.key === key) {
        steps.push({
          nodeId: node.id, found: true, path: [...path], snapshot: snap(),
          message: `${K} ya está en una hoja: no se permiten claves repetidas.`,
        });
        return { steps, result: { duplicate: true } };
      }
      const existing = node.key;
      steps.push({
        nodeId: node.id, found: false, path: [...path], snapshot: snap(),
        message: `Hoja ocupada por ${fmt(existing)}. Colisión: creamos internos de ${radix} hijos hasta que los residuos de ${r} bits difieran.`,
      });
      // Dividir en la copia mientras los dígitos (grupos de r bits) coincidan.
      const target = byId(work, node.id);
      target.key = null;
      let cur = target;
      let lv = level;
      while (digitAt(existing, lv, width, r) === digitAt(key, lv, width, r) && lv < groups) {
        const d = digitAt(key, lv, width, r);
        const child = internal();
        cur.children[d] = child;
        path.push(cur.id);
        steps.push({
          nodeId: cur.id, level: lv, digit: d, found: false, path: [...path], snapshot: snap(),
          message: `Nivel ${lv}: residuo de ${fmt(existing)} y ${K} coincide (${digitBits(d, r)}). Bajamos al hijo ${d}.`,
        });
        cur = child;
        lv++;
      }
      const dE = digitAt(existing, lv, width, r);
      const dK = digitAt(key, lv, width, r);
      cur.children[dE] = { id: node.id, key: existing, children: new Array(radix).fill(null) };
      cur.children[dK] = { id: tempId--, key, children: new Array(radix).fill(null) };
      steps.push({
        nodeId: cur.id, level: lv, digit: dK, found: false, path: [...path], snapshot: snap(),
        message: `Nivel ${lv}: difieren (${fmt(existing)}=${digitBits(dE, r)}→hijo ${dE}, ${K}=${digitBits(dK, r)}→hijo ${dK}). Se colocan ambas hojas.`,
      });
      return { steps, result: { split: true } };
    }
    // Interno: descender por el dígito.
    const d = digitAt(key, level, width, r);
    steps.push({
      nodeId: node.id, level, digit: d, found: false, path: [...path], snapshot: snap(),
      message: `Nodo interno: residuo nivel ${level} de ${bin} es ${digitBits(d, r)} → hijo ${d}.`,
    });
    if (!node.children[d]) {
      const wnode = byId(work, node.id);
      wnode.children[d] = { id: tempId--, key, children: new Array(radix).fill(null) };
      steps.push({
        nodeId: node.id, level, digit: d, found: false, path: [...path], snapshot: snap(),
        message: `Hijo ${d} libre: colocamos ${K} como hoja.`,
      });
      return { steps, result: { done: true } };
    }
    node = node.children[d];
    level++;
  }
}

export function searchSteps(root, key, width, r, fmt = (x) => String(x)) {
  const radix = RADIX(r);
  const steps = [];
  const bin = toBinary(key, width);
  const K = fmt(key);
  let node = root;
  let level = 0;
  const path = [];

  if (!root) {
    steps.push({ nodeId: null, found: false, message: `Árbol vacío: ${K} no está.` });
    return { steps, result: { found: false } };
  }
  while (node) {
    path.push(node.id);
    if (node.key !== null && node.key !== undefined) {
      const match = node.key === key;
      steps.push({
        nodeId: node.id, found: match, path: [...path],
        message: match
          ? `¡Encontrado! ${K} está en una hoja (nivel ${level}).`
          : `Hoja con ${fmt(node.key)} ≠ ${K}: no está.`,
      });
      return { steps, result: { found: match, nodeId: match ? node.id : null } };
    }
    const d = digitAt(key, level, width, r);
    steps.push({
      nodeId: node.id, level, digit: d, found: false, path: [...path],
      message: `Nodo interno: residuo nivel ${level} es ${digitBits(d, r)} → hijo ${d}.`,
    });
    node = node.children[d];
    level++;
  }
  steps.push({ nodeId: null, found: false, path: [...path], message: `Enlace vacío: ${K} no está.` });
  return { steps, result: { found: false } };
}

// ---------- Aplicación real ----------
export function insert(root, key, width, r) {
  const radix = RADIX(r);
  const groups = groupsCount(width, r);
  if (!root) return makeNode(key, radix);

  function place(node, level) {
    if (node.key !== null && node.key !== undefined) {
      const existing = node.key;
      if (existing === key) return node;
      const top = makeNode(null, radix);
      let cur = top;
      let lv = level;
      while (digitAt(existing, lv, width, r) === digitAt(key, lv, width, r) && lv < groups) {
        const d = digitAt(key, lv, width, r);
        const child = makeNode(null, radix);
        cur.children[d] = child;
        cur = child;
        lv++;
      }
      cur.children[digitAt(existing, lv, width, r)] = makeNode(existing, radix);
      cur.children[digitAt(key, lv, width, r)] = makeNode(key, radix);
      return top;
    }
    const d = digitAt(key, level, width, r);
    if (!node.children[d]) node.children[d] = makeNode(key, radix);
    else node.children[d] = place(node.children[d], level + 1);
    return node;
  }
  return place(root, 0);
}

export function remove(root, key, width, r) {
  function prune(node) {
    if (!node) return null;
    if (node.key !== null && node.key !== undefined) {
      return node.key === key ? null : node;
    }
    node.children = node.children.map(prune);
    const kids = node.children.filter(Boolean);
    if (kids.length === 0) return null;
    // Colapsar si queda un único hijo que es hoja.
    if (kids.length === 1 && kids[0].key !== null && kids[0].key !== undefined) {
      return kids[0];
    }
    return node;
  }
  return prune(root);
}

export function deleteSteps(root, key, width, r, fmt = (x) => String(x)) {
  const steps = [];
  const K = fmt(key);
  let node = root;
  let level = 0;
  const path = [];
  if (!root) {
    steps.push({ nodeId: null, found: false, message: `Árbol vacío: nada que eliminar.` });
    return { steps, result: { found: false } };
  }
  while (node) {
    path.push(node.id);
    if (node.key !== null && node.key !== undefined) {
      if (node.key === key) {
        steps.push({
          nodeId: node.id, found: true, deleting: node.id, path: [...path],
          message: `Encontrada la hoja ${K}. La eliminamos y colapsamos internos de un solo hijo.`,
        });
        return { steps, result: { found: true } };
      }
      steps.push({ nodeId: node.id, found: false, path: [...path], message: `Hoja ${fmt(node.key)} ≠ ${K}: no está.` });
      return { steps, result: { found: false } };
    }
    const d = digitAt(key, level, width, r);
    steps.push({
      nodeId: node.id, level, digit: d, found: false, path: [...path],
      message: `Nodo interno: residuo nivel ${level} → hijo ${d}.`,
    });
    node = node.children[d];
    level++;
  }
  steps.push({ nodeId: null, found: false, path: [...path], message: `${K} no está: nada que eliminar.` });
  return { steps, result: { found: false } };
}

export function countKeys(root) {
  if (!root) return 0;
  const isKey = root.key !== null && root.key !== undefined;
  return (isKey ? 1 : 0) + root.children.reduce((s, c) => s + countKeys(c), 0);
}

export function height(root) {
  if (!root) return 0;
  return 1 + root.children.reduce((m, c) => Math.max(m, height(c)), 0);
}
