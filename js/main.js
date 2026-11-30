/**
 * main.js — Punto de entrada. Registra los módulos y maneja la navegación.
 *
 * Cada módulo exporta una función `render(container)` que dibuja su contenido
 * dentro del elemento raíz y devuelve (opcionalmente) una función de limpieza.
 */

import { renderHome } from "./modules/home.js";
import { renderSequentialBinary } from "./modules/sequentialBinary.js";
import { renderHashing } from "./modules/hashing.js";
import { renderDigitalTrees } from "./modules/digitalTrees.js";
import { renderMultiResidue } from "./modules/multiResidue.js";
import { renderIndexTable } from "./modules/indexTable.js";
import { renderGrid } from "./modules/grid.js";
import { renderKdTree } from "./modules/kdtree.js";

const modules = {
  home: renderHome,
  "sequential-binary": renderSequentialBinary,
  hashing: renderHashing,
  "digital-trees": renderDigitalTrees,
  "multi-residue": renderMultiResidue,
  "index-table": renderIndexTable,
  grid: renderGrid,
  kdtree: renderKdTree,
};

const root = document.getElementById("app-root");
const nav = document.getElementById("main-nav");
let cleanup = null;

function navigate(moduleName) {
  const renderFn = modules[moduleName];
  if (!renderFn) return;

  // Limpieza del módulo anterior (p. ej. detener temporizadores).
  if (typeof cleanup === "function") {
    cleanup();
    cleanup = null;
  }

  root.innerHTML = "";
  cleanup = renderFn(root) || null;

  // Actualizar estado visual de la navegación.
  nav.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.module === moduleName);
  });
}

nav.addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-item");
  if (!btn || btn.disabled) return;
  navigate(btn.dataset.module);
});

// Vista inicial.
navigate("home");
