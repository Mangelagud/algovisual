/**
 * digitalTrees.js — Árboles digitales que generan "pasos" para visualizar.
 *
 * Se implementan dos estructuras que ramifican según los BITS de la clave,
 * leídos de más significativo (MSB) a menos significativo:
 *
 *  1. DST (Digital Search Tree / árbol de búsqueda digital):
 *     cada nodo ALMACENA una clave. Al insertar, se compara con el nodo actual;
 *     si no coincide, se baja a la izquierda (bit 0) o derecha (bit 1) según el
 *     bit correspondiente al nivel, y el bit avanza en cada nivel.
 *
 *  2. Trie por residuos (Radix / trie binario):
 *     las claves viven SOLO en las hojas. Los nodos internos solo ramifican por
 *     bits. Al insertar, se desciende por bits hasta encontrar un hueco; si hay
 *     colisión con una hoja, se crean nodos internos hasta que los bits difieran.
 *
 * Representación del árbol (para ambas, árbol binario):
 *   node = { key: number|null, bit: number, left: node|null, right: node|null, id }
 *   - DST: `key` es la clave almacenada en ese nodo.
 *   - Trie: nodos internos tienen key=null; las hojas tienen key.
 *
 * Un "paso" describe qué nodo resaltar y el bit evaluado:
 *   { nodeId, bitIndex, bitValue, action, found, message }
 */

// Devuelve el bit en la posición `pos` (0 = MSB) de `key` con `width` bits.
export function bitAt(key, pos, width) {
  const shift = width - 1 - pos;
  return (key >> shift) & 1;
}

// Representación binaria de la clave con ancho fijo.
export function toBinary(key, width) {
  return (key >>> 0).toString(2).padStart(width, "0");
}

let idCounter = 0;
const newId = () => ++idCounter;

// Clona en profundidad un árbol (conservando ids) para snapshots de animación.
export function cloneTree(node) {
  if (!node) return null;
  return {
    id: node.id,
    key: node.key,
    bit: node.bit ?? null,
    left: cloneTree(node.left),
    right: cloneTree(node.right),
  };
}

// ---------- DST: Árbol de búsqueda digital ----------

export function dstInsertSteps(root, key, width, fmt = (x) => String(x)) {
  const steps = [];
  const bin = toBinary(key, width);
  const K = fmt(key);

  if (!root) {
    steps.push({
      nodeId: null, bitIndex: null, bitValue: null, found: false,
      message: `Insertar ${K} (${bin}): el árbol está vacío. ${K} será la raíz.`,
    });
    return { steps, result: { makeRoot: true } };
  }

  let node = root;
  let level = 0;
  const path = [];
  while (true) {
    path.push(node.id);
    if (node.key === key) {
      steps.push({
        nodeId: node.id, bitIndex: null, bitValue: null, found: true, path: [...path],
        message: `${K} ya está en el árbol (nodo ${fmt(node.key)}): no se permiten claves repetidas.`,
      });
      return { steps, result: { duplicate: true } };
    }
    const b = bitAt(key, level, width);
    steps.push({
      nodeId: node.id, bitIndex: level, bitValue: b, found: false, path: [...path],
      message: `Nodo ${fmt(node.key)}: no coincide. Bit ${level} de ${bin} es ${b} → ${b === 0 ? "izquierda" : "derecha"}.`,
    });
    const dir = b === 0 ? "left" : "right";
    if (!node[dir]) {
      steps.push({
        nodeId: node.id, bitIndex: level, bitValue: b, found: false, path: [...path],
        message: `${dir === "left" ? "Izquierda" : "Derecha"} libre: colocamos ${K} como hijo ${b === 0 ? "izquierdo" : "derecho"} del nodo ${fmt(node.key)}.`,
      });
      return { steps, result: { parentId: node.id, dir, level } };
    }
    node = node[dir];
    level++;
  }
}

export function dstSearchSteps(root, key, width, fmt = (x) => String(x)) {
  const steps = [];
  const bin = toBinary(key, width);
  const K = fmt(key);
  let node = root;
  let level = 0;
  const path = [];

  if (!root) {
    steps.push({ nodeId: null, found: false, message: `El árbol está vacío: ${K} no está.` });
    return { steps, result: { found: false } };
  }

  while (node) {
    path.push(node.id);
    if (node.key === key) {
      steps.push({
        nodeId: node.id, bitIndex: null, bitValue: null, found: true, path: [...path],
        message: `¡Encontrado! ${K} está en el árbol (nivel ${level}).`,
      });
      return { steps, result: { found: true, nodeId: node.id } };
    }
    const b = bitAt(key, level, width);
    steps.push({
      nodeId: node.id, bitIndex: level, bitValue: b, found: false, path: [...path],
      message: `Nodo ${fmt(node.key)}: no coincide. Bit ${level} de ${bin} es ${b} → ${b === 0 ? "izquierda" : "derecha"}.`,
    });
    node = b === 0 ? node.left : node.right;
    level++;
  }
  steps.push({
    nodeId: null, found: false, path: [...path],
    message: `Llegamos a un enlace vacío: ${K} no está en el árbol.`,
  });
  return { steps, result: { found: false } };
}

// ---------- Trie por residuos (radix binario) ----------

export function trieInsertSteps(root, key, width, fmt = (x) => String(x)) {
  const steps = [];
  const bin = toBinary(key, width);
  const K = fmt(key);

  // Caso árbol vacío.
  if (!root) {
    steps.push({
      nodeId: null, bitIndex: null, bitValue: null, found: false,
      message: `Insertar ${K} (${bin}): árbol vacío. ${K} queda como hoja raíz.`,
    });
    return { steps, result: { makeLeafRoot: true } };
  }

  // Trabajamos sobre una COPIA del árbol para poder adjuntar un snapshot del
  // estado parcial en cada paso (así la animación muestra la creación de los
  // nodos internos, no solo el resultado final).
  const work = cloneTree(root);
  const byId = (n, id) => (!n ? null : n.id === id ? n : byId(n.left, id) || byId(n.right, id));
  const snap = () => cloneTree(work);
  // ids temporales para los internos nuevos (negativos para no chocar).
  let tempId = -1;
  const internalNode = () => ({ id: tempId--, key: null, bit: null, left: null, right: null });

  let node = root; // recorremos el árbol original para localizar la hoja
  let level = 0;
  const path = [];

  while (true) {
    path.push(node.id);
    if (node.key !== null && node.key !== undefined) {
      // Es una hoja. Si coincide, duplicado; si no, hay que dividir.
      if (node.key === key) {
        steps.push({
          nodeId: node.id, found: true, path: [...path], snapshot: snap(),
          message: `${K} ya está en una hoja: no se permiten claves repetidas.`,
        });
        return { steps, result: { duplicate: true } };
      }
      const existing = node.key;
      const eBin = toBinary(existing, width);
      steps.push({
        nodeId: node.id, found: false, path: [...path], snapshot: snap(),
        message: `Hoja ocupada por ${fmt(existing)} (${eBin}). Colisión de prefijo con ${K} (${bin}): comparamos sus bits a partir del nivel ${level}.`,
      });

      // En la copia, reemplazamos la hoja por internos mientras los bits
      // coincidan, tomando snapshot en cada paso.
      const target = byId(work, node.id); // la hoja en la copia
      target.key = null; // pasa a interno
      let cur = target;
      let lv = level;
      while (bitAt(existing, lv, width) === bitAt(key, lv, width)) {
        const b = bitAt(key, lv, width);
        const child = internalNode();
        cur[b === 0 ? "left" : "right"] = child;
        path.push(cur.id);
        steps.push({
          nodeId: cur.id, bitIndex: lv, bitValue: b, found: false, path: [...path], snapshot: snap(),
          message: `Bit ${lv}: ${fmt(existing)} y ${K} coinciden (${b}). Creamos un nodo interno y bajamos ${b === 0 ? "a la izquierda" : "a la derecha"}.`,
        });
        cur = child;
        lv++;
      }
      // Bits divergen: colocamos ambas hojas en la copia.
      const bE = bitAt(existing, lv, width);
      const bK = bitAt(key, lv, width);
      cur[bE === 0 ? "left" : "right"] = { id: node.id, key: existing, bit: null, left: null, right: null };
      cur[bK === 0 ? "left" : "right"] = { id: tempId--, key, bit: null, left: null, right: null };
      steps.push({
        nodeId: cur.id, bitIndex: lv, bitValue: bK, found: false, path: [...path], snapshot: snap(),
        message: `Bit ${lv}: difieren (${fmt(existing)}=${bE}, ${K}=${bK}). ${fmt(existing)} va ${bE === 0 ? "a la izquierda" : "a la derecha"} y ${K} ${bK === 0 ? "a la izquierda" : "a la derecha"}.`,
      });
      return { steps, result: { splitAtId: node.id, existingKey: node.key, startLevel: level } };
    }
    // Nodo interno: ramificar por el bit actual.
    const b = bitAt(key, level, width);
    steps.push({
      nodeId: node.id, bitIndex: level, bitValue: b, found: false, path: [...path], snapshot: snap(),
      message: `Nodo interno: bit ${level} de ${bin} es ${b} → ${b === 0 ? "izquierda" : "derecha"}.`,
    });
    const dir = b === 0 ? "left" : "right";
    if (!node[dir]) {
      // Colocar la hoja nueva en la copia para el snapshot final.
      const wnode = byId(work, node.id);
      wnode[dir] = { id: tempId--, key, bit: null, left: null, right: null };
      steps.push({
        nodeId: node.id, bitIndex: level, bitValue: b, found: false, path: [...path], snapshot: snap(),
        message: `${dir === "left" ? "Izquierda" : "Derecha"} libre: colocamos ${K} como hoja.`,
      });
      return { steps, result: { parentId: node.id, dir } };
    }
    node = node[dir];
    level++;
  }
}

export function trieSearchSteps(root, key, width, fmt = (x) => String(x)) {
  const steps = [];
  const bin = toBinary(key, width);
  const K = fmt(key);
  let node = root;
  let level = 0;
  const path = [];

  if (!root) {
    steps.push({ nodeId: null, found: false, message: `El árbol está vacío: ${K} no está.` });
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
          : `Hoja con ${fmt(node.key)} ≠ ${K}: no está en el árbol.`,
      });
      return { steps, result: { found: match, nodeId: match ? node.id : null } };
    }
    const b = bitAt(key, level, width);
    steps.push({
      nodeId: node.id, bitIndex: level, bitValue: b, found: false, path: [...path],
      message: `Nodo interno: bit ${level} de ${bin} es ${b} → ${b === 0 ? "izquierda" : "derecha"}.`,
    });
    node = b === 0 ? node.left : node.right;
    level++;
  }
  steps.push({
    nodeId: null, found: false, path: [...path],
    message: `Enlace vacío: ${K} no está en el árbol.`,
  });
  return { steps, result: { found: false } };
}

// ---------- Aplicación real de las operaciones sobre el árbol ----------
// (La UI las llama al terminar la animación.)

export function makeNode(key, bit = null) {
  return { id: newId(), key: key ?? null, bit, left: null, right: null };
}

// DST: inserta `key` descendiendo por bits y creándolo donde haya hueco.
export function dstInsert(root, key, width) {
  if (!root) return makeNode(key);
  let node = root;
  let level = 0;
  while (true) {
    if (node.key === key) return root; // duplicado
    const b = bitAt(key, level, width);
    const dir = b === 0 ? "left" : "right";
    if (!node[dir]) {
      node[dir] = makeNode(key);
      return root;
    }
    node = node[dir];
    level++;
  }
}

// Trie: inserta `key` como hoja, dividiendo hojas en conflicto con nodos internos.
export function trieInsert(root, key, width) {
  if (!root) return makeNode(key);

  function place(node, level) {
    if (node.key !== null && node.key !== undefined) {
      // Hoja existente: crear internos hasta que difieran los bits.
      const existing = node.key;
      if (existing === key) return node; // duplicado
      const internal = makeNode(null);
      let cur = internal;
      let lv = level;
      // Bajar creando internos mientras los bits coincidan.
      while (bitAt(existing, lv, width) === bitAt(key, lv, width)) {
        const b = bitAt(key, lv, width);
        const child = makeNode(null);
        cur[b === 0 ? "left" : "right"] = child;
        cur = child;
        lv++;
      }
      // Ahora difieren: colocar ambas hojas.
      const bE = bitAt(existing, lv, width);
      const bK = bitAt(key, lv, width);
      cur[bE === 0 ? "left" : "right"] = makeNode(existing);
      cur[bK === 0 ? "left" : "right"] = makeNode(key);
      return internal;
    }
    // Nodo interno: descender/crear hoja.
    const b = bitAt(key, level, width);
    const dir = b === 0 ? "left" : "right";
    if (!node[dir]) {
      node[dir] = makeNode(key);
    } else {
      node[dir] = place(node[dir], level + 1);
    }
    return node;
  }

  return place(root, 0);
}

// Cuenta claves almacenadas (DST: todos los nodos con key; Trie: hojas).
export function countKeys(root) {
  if (!root) return 0;
  const isLeafKey = root.key !== null && root.key !== undefined;
  return (isLeafKey ? 1 : 0) + countKeys(root.left) + countKeys(root.right);
}

// Altura del árbol (nº de niveles).
export function height(root) {
  if (!root) return 0;
  return 1 + Math.max(height(root.left), height(root.right));
}

// ---------- Recolección de claves (para reinsertar al borrar en DST) ----------

// Devuelve las claves en orden de recorrido (DST: preorden de nodos con key).
export function collectKeys(root) {
  const out = [];
  (function walk(n) {
    if (!n) return;
    if (n.key !== null && n.key !== undefined) out.push(n.key);
    walk(n.left);
    walk(n.right);
  })(root);
  return out;
}

// ---------- Borrado DST ----------
// Estrategia: localizar la clave; al borrarla, se reconstruye reinsertando
// todas las claves restantes preservando la estructura digital. Esto reorganiza
// correctamente incluso si se borra la raíz.

export function dstDeleteSteps(root, key, width, fmt = (x) => String(x)) {
  const steps = [];
  const bin = toBinary(key, width);
  const K = fmt(key);
  let node = root;
  let level = 0;
  const path = [];

  if (!root) {
    steps.push({ nodeId: null, found: false, message: `El árbol está vacío: nada que eliminar.` });
    return { steps, result: { found: false } };
  }

  while (node) {
    path.push(node.id);
    if (node.key === key) {
      steps.push({
        nodeId: node.id, found: true, deleting: node.id, path: [...path],
        message: `Encontrado ${K}. Lo eliminamos y se reinsertan las claves de su subárbol para conservar la estructura.`,
      });
      return { steps, result: { found: true, deleteKey: key } };
    }
    const b = bitAt(key, level, width);
    steps.push({
      nodeId: node.id, bitIndex: level, bitValue: b, found: false, path: [...path],
      message: `Nodo ${fmt(node.key)}: no coincide. Bit ${level} de ${bin} es ${b} → ${b === 0 ? "izquierda" : "derecha"}.`,
    });
    node = b === 0 ? node.left : node.right;
    level++;
  }
  steps.push({ nodeId: null, found: false, path: [...path], message: `${K} no está en el árbol: nada que eliminar.` });
  return { steps, result: { found: false } };
}

// Reconstruye el DST sin `key`: recolecta todas las claves, quita la borrada y
// reinserta en orden. Devuelve la nueva raíz.
export function dstDelete(root, key, width) {
  const keys = collectKeys(root).filter((k) => k !== key);
  let fresh = null;
  for (const k of keys) fresh = dstInsert(fresh, k, width);
  return fresh;
}

// ---------- Borrado Trie ----------
// Se localiza la hoja; al quitarla, se colapsan los nodos internos que queden
// con un solo hijo (o sin hijos) para mantener el trie compacto.

export function trieDeleteSteps(root, key, width, fmt = (x) => String(x)) {
  const steps = [];
  const bin = toBinary(key, width);
  const K = fmt(key);
  let node = root;
  let level = 0;
  const path = [];

  if (!root) {
    steps.push({ nodeId: null, found: false, message: `El árbol está vacío: nada que eliminar.` });
    return { steps, result: { found: false } };
  }

  while (node) {
    path.push(node.id);
    if (node.key !== null && node.key !== undefined) {
      if (node.key === key) {
        steps.push({
          nodeId: node.id, found: true, deleting: node.id, path: [...path],
          message: `Encontrada la hoja ${K}. La eliminamos y colapsamos los nodos internos que queden con un solo hijo.`,
        });
        return { steps, result: { found: true, deleteKey: key } };
      }
      steps.push({
        nodeId: node.id, found: false, path: [...path],
        message: `Hoja con ${fmt(node.key)} ≠ ${K}: no está en el árbol.`,
      });
      return { steps, result: { found: false } };
    }
    const b = bitAt(key, level, width);
    steps.push({
      nodeId: node.id, bitIndex: level, bitValue: b, found: false, path: [...path],
      message: `Nodo interno: bit ${level} de ${bin} es ${b} → ${b === 0 ? "izquierda" : "derecha"}.`,
    });
    node = b === 0 ? node.left : node.right;
    level++;
  }
  steps.push({ nodeId: null, found: false, path: [...path], message: `${K} no está en el árbol: nada que eliminar.` });
  return { steps, result: { found: false } };
}

// Quita la hoja `key` del trie y colapsa internos de un solo hijo.
export function trieDelete(root, key, width) {
  function prune(node) {
    if (!node) return null;
    // Hoja.
    if (node.key !== null && node.key !== undefined) {
      return node.key === key ? null : node;
    }
    // Interno: podar hijos.
    node.left = prune(node.left);
    node.right = prune(node.right);
    // Colapsar: si quedó sin hijos, desaparece; si quedó con un único hijo que
    // es una HOJA, se sustituye por esa hoja (trie compacto).
    if (!node.left && !node.right) return null;
    const onlyChild = !node.left ? node.right : !node.right ? node.left : null;
    if (onlyChild && onlyChild.key !== null && onlyChild.key !== undefined) {
      return onlyChild;
    }
    return node;
  }
  return prune(root);
}
