/**
 * search.js — Algoritmos de búsqueda que generan "pasos" para visualizar.
 *
 * Cada función devuelve un array de pasos. Un paso tiene esta forma:
 * {
 *   line:      número de línea del pseudocódigo a resaltar,
 *   compare:   índice que se está comparando ahora (o null),
 *   mid:       índice del punto medio (solo binaria) (o null),
 *   lo, hi:    límites del rango activo (solo binaria),
 *   found:     índice encontrado (o null),
 *   discarded: array de índices ya descartados,
 *   message:   texto explicativo del paso,
 *   comparisons: número acumulado de comparaciones realizadas,
 * }
 *
 * Separar la generación de pasos de la interfaz permite probar la lógica de
 * forma aislada y reutilizar el mismo motor de reproducción en toda la app.
 */

/**
 * Búsqueda secuencial (lineal).
 * Recorre el arreglo de izquierda a derecha comparando cada elemento.
 * No requiere que el arreglo esté ordenado.
 */
export function sequentialSearch(arr, target) {
  const steps = [];
  let comparisons = 0;

  steps.push({
    line: 0,
    compare: null,
    found: null,
    discarded: [],
    comparisons,
    message: `Buscamos el valor ${target} recorriendo el arreglo desde el inicio.`,
  });

  for (let i = 0; i < arr.length; i++) {
    comparisons++;
    steps.push({
      line: 1,
      compare: i,
      found: null,
      discarded: arr.slice(0, i).map((_, k) => k),
      comparisons,
      message: `Comparando posición ${i}: ¿${arr[i]} === ${target}?`,
    });

    if (arr[i] === target) {
      steps.push({
        line: 2,
        compare: null,
        found: i,
        discarded: arr.slice(0, i).map((_, k) => k),
        comparisons,
        message: `¡Encontrado! El valor ${target} está en la posición ${i}. Comparaciones: ${comparisons}.`,
      });
      return steps;
    }
  }

  steps.push({
    line: 4,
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
 */
export function binarySearch(arr, target) {
  const steps = [];
  let comparisons = 0;
  let lo = 0;
  let hi = arr.length - 1;
  const discarded = new Set();

  steps.push({
    line: 0,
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
    comparisons++;

    steps.push({
      line: 2,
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
        line: 3,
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
      // Descartar mitad izquierda (incluyendo mid).
      for (let k = lo; k <= mid; k++) discarded.add(k);
      lo = mid + 1;
      steps.push({
        line: 4,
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
      // Descartar mitad derecha (incluyendo mid).
      for (let k = mid; k <= hi; k++) discarded.add(k);
      hi = mid - 1;
      steps.push({
        line: 6,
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
    line: 8,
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

export const PSEUDOCODE = {
  sequential: [
    "function secuencial(A, x):",
    "  para i = 0 hasta n-1:",
    "    si A[i] == x:",
    "      devolver i",
    "  devolver -1   // no encontrado",
  ],
  binary: [
    "function binaria(A, x):   // A ordenado",
    "  lo = 0;  hi = n-1",
    "  mientras lo <= hi:",
    "    mid = (lo + hi) / 2",
    "    si A[mid] == x: devolver mid",
    "    si A[mid] < x:",
    "      lo = mid + 1",
    "    si no:",
    "      hi = mid - 1",
    "  devolver -1   // no encontrado",
  ],
};
