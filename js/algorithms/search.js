/**
 * search.js — Algoritmos de búsqueda que generan "pasos" para visualizar.
 *
 * Cada función devuelve un array de pasos. Un paso tiene esta forma:
 * {
 *   compare:   índice que se está comparando ahora (o null),
 *   mid:       índice del punto medio (solo binaria) (o null),
 *   lo, hi:    límites del rango activo (solo binaria),
 *   found:     índice encontrado (o null),
 *   discarded: array de índices ya descartados,
 *   message:   texto explicativo del paso,
 *   comparisons: número acumulado de comparaciones realizadas,
 * }
 *
 * Soporte de "huecos": el arreglo puede tener posiciones vacías representadas
 * con `null` (p. ej. un arreglo creado a medio llenar). Esas posiciones se
 * omiten en la búsqueda secuencial y se tratan como celdas sin valor en la
 * binaria.
 *
 * Separar la generación de pasos de la interfaz permite probar la lógica de
 * forma aislada y reutilizar el mismo motor de reproducción en toda la app.
 */

const isEmpty = (v) => v === null || v === undefined;

/**
 * Búsqueda secuencial (lineal).
 * Recorre el arreglo de izquierda a derecha comparando cada elemento.
 * No requiere que el arreglo esté ordenado. Omite las posiciones vacías.
 */
export function sequentialSearch(arr, target) {
  const steps = [];
  let comparisons = 0;

  steps.push({
    compare: null,
    found: null,
    discarded: [],
    comparisons,
    message: `Buscamos el valor ${target} recorriendo el arreglo desde el inicio.`,
  });

  for (let i = 0; i < arr.length; i++) {
    if (isEmpty(arr[i])) {
      steps.push({
        compare: i,
        found: null,
        discarded: range(0, i - 1),
        comparisons,
        message: `Posición ${i} está vacía: la omitimos.`,
      });
      continue;
    }

    comparisons++;
    steps.push({
      compare: i,
      found: null,
      discarded: range(0, i - 1),
      comparisons,
      message: `Comparando posición ${i}: ¿${arr[i]} === ${target}?`,
    });

    if (arr[i] === target) {
      steps.push({
        compare: null,
        found: i,
        discarded: range(0, i - 1),
        comparisons,
        message: `¡Encontrado! El valor ${target} está en la posición ${i}. Comparaciones: ${comparisons}.`,
      });
      return steps;
    }
  }

  steps.push({
    compare: null,
    found: null,
    discarded: arr.map((_, k) => k),
    comparisons,
    message: `El valor ${target} no está en el arreglo. Comparaciones realizadas: ${comparisons}.`,
  });
  return steps;
}

/**
 * Búsqueda binaria.
 * REQUIERE que el arreglo esté ordenado de forma ascendente.
 * En cada paso descarta la mitad del rango de búsqueda.
 * Si el punto medio cae en una posición vacía, se trata como "no comparable".
 */
export function binarySearch(arr, target) {
  const steps = [];
  let comparisons = 0;
  let lo = 0;
  let hi = arr.length - 1;
  const discarded = new Set();

  steps.push({
    compare: null,
    mid: null,
    lo,
    hi,
    found: null,
    discarded: [],
    comparisons,
    message: `Buscamos ${target}. El arreglo debe estar ordenado. Rango inicial: [${lo}, ${hi}].`,
  });

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);

    // Si el punto medio está vacío, lo descartamos y seguimos con la derecha.
    if (isEmpty(arr[mid])) {
      discarded.add(mid);
      lo = mid + 1;
      steps.push({
        compare: null,
        mid: null,
        lo,
        hi,
        found: null,
        discarded: [...discarded],
        comparisons,
        message: `Posición ${mid} está vacía: la descartamos. Nuevo rango: [${lo}, ${hi}].`,
      });
      continue;
    }

    comparisons++;
    steps.push({
      compare: null,
      mid,
      lo,
      hi,
      found: null,
      discarded: [...discarded],
      comparisons,
      message: `Punto medio en posición ${mid} (valor ${arr[mid]}). Comparamos con ${target}.`,
    });

    if (arr[mid] === target) {
      steps.push({
        compare: null,
        mid,
        lo,
        hi,
        found: mid,
        discarded: [...discarded],
        comparisons,
        message: `¡Encontrado! ${target} está en la posición ${mid}. Comparaciones: ${comparisons}.`,
      });
      return steps;
    }

    if (arr[mid] < target) {
      for (let k = lo; k <= mid; k++) discarded.add(k);
      lo = mid + 1;
      steps.push({
        compare: null,
        mid: null,
        lo,
        hi,
        found: null,
        discarded: [...discarded],
        comparisons,
        message: `${arr[mid]} < ${target}: descartamos la mitad izquierda. Nuevo rango: [${lo}, ${hi}].`,
      });
    } else {
      for (let k = mid; k <= hi; k++) discarded.add(k);
      hi = mid - 1;
      steps.push({
        compare: null,
        mid: null,
        lo,
        hi,
        found: null,
        discarded: [...discarded],
        comparisons,
        message: `${arr[mid]} > ${target}: descartamos la mitad derecha. Nuevo rango: [${lo}, ${hi}].`,
      });
    }
  }

  steps.push({
    compare: null,
    mid: null,
    lo,
    hi,
    found: null,
    discarded: arr.map((_, k) => k),
    comparisons,
    message: `El rango quedó vacío: ${target} no está en el arreglo. Comparaciones: ${comparisons}.`,
  });
  return steps;
}

// Devuelve los índices [a, b] inclusive (vacío si a > b).
function range(a, b) {
  const out = [];
  for (let k = a; k <= b; k++) out.push(k);
  return out;
}
