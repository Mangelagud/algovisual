/**
 * app.js — Cáscara de navegación (4 niveles + drawer + tarjetas) que monta los
 * módulos de visualización reales en el workspace.
 *
 * Los módulos (search, hashing, árboles, etc.) se conservan tal cual: cada uno
 * exporta renderXxx(container). Aquí los importamos y, al entrar a un subtema
 * con `module`, llamamos a esa función sobre el lienzo en lugar de la maqueta.
 */

import { renderSequentialBinary } from "./modules/sequentialBinary.js";
import { renderHashing } from "./modules/hashing.js";
import { renderDigitalTrees } from "./modules/digitalTrees.js";
import { renderMultiResidue } from "./modules/multiResidue.js";
import { renderIndexTable } from "./modules/indexTable.js";
import { renderHuffman } from "./modules/huffman.js";

// Mapa de módulos disponibles (id -> función de render).
const MODULES = {
  "sequential-binary": renderSequentialBinary,
  hashing: renderHashing,
  "digital-trees": renderDigitalTrees,
  "multi-residue": renderMultiResidue,
  "index-table": renderIndexTable,
  huffman: renderHuffman,
};

// =========================================================================
// Árbol de temas. `module` marca los subtemas conectados a un módulo real.
// =========================================================================
const TREE_DATA = {
  busquedas: {
    id: "busquedas", title: "Búsquedas", svgKey: "root_busquedas", theme: "blue",
    categories: {
      internas: {
        id: "internas", title: "Búsquedas Internas", prompt: "Seleccione un método", svgKey: "cat_internas",
        subtopics: {
          secuencial: { id: "secuencial", title: "Búsqueda Secuencial", svgKey: "int_secuencial", module: "sequential-binary" },
          binaria:    { id: "binaria",    title: "Búsqueda Binaria",    svgKey: "int_binaria",    module: "sequential-binary" },
          hash:       { id: "hash",       title: "Búsquedas Hash",      svgKey: "int_hash",       module: "hashing" },
        },
      },
      arboles: {
        id: "arboles", title: "Árboles de búsqueda", prompt: "Seleccione un tipo de árbol", svgKey: "cat_arboles_busq",
        subtopics: {
          digitales: { id: "digitales", title: "Árboles digitales",   svgKey: "int_residuos",   module: "digital-trees" },
          residuos:  { id: "residuos",  title: "Residuos múltiple",   svgKey: "int_residuos",   module: "multi-residue" },
          huffman:   { id: "huffman",   title: "Árbol de Huffman",    svgKey: "cat_arboles",    module: "huffman" },
        },
      },
      indices: {
        id: "indices", title: "Índices para archivos", prompt: "Seleccione el número de niveles", svgKey: "cat_indices",
        subtopics: {
          un_nivel:   { id: "un_nivel",   title: "Un Nivel",   svgKey: "idx_un_nivel",   module: "index-table" },
          multinivel: { id: "multinivel", title: "Multinivel", svgKey: "idx_multinivel", module: "index-table" },
        },
      },
    },
  },

  grafos: {
    id: "grafos", title: "Grafos", svgKey: "root_grafos", theme: "teal",
    categories: {
      operaciones: {
        id: "operaciones", title: "Operaciones", prompt: "Seleccione un tipo de operación", svgKey: "cat_operaciones",
        subtopics: {
          un_grafo:   { id: "un_grafo",   title: "Un Grafo",   svgKey: "gr_un_grafo" },
          dos_grafos: { id: "dos_grafos", title: "Dos Grafos", svgKey: "gr_dos_grafos" },
        },
      },
      arboles: {
        id: "arboles", title: "Árboles como grafos", prompt: "Seleccione un tema", svgKey: "cat_arboles",
        subtopics: {
          expansion:        { id: "expansion",        title: "Árbol de Expansión",        svgKey: "gr_expansion" },
          expansion_minima: { id: "expansion_minima", title: "Árbol de Expansión Mínima", svgKey: "gr_mst" },
          recorridos:       { id: "recorridos",       title: "Recorridos BFS y DFS",      svgKey: "gr_recorridos" },
        },
      },
      algoritmos: {
        id: "algoritmos", title: "Algoritmos", prompt: "Seleccione un algoritmo", svgKey: "cat_algoritmos",
        subtopics: {
          dijkstra:     { id: "dijkstra",     title: "Dijkstra",       svgKey: "gr_dijkstra" },
          prim_kruskal: { id: "prim_kruskal", title: "Prim y Kruskal", svgKey: "gr_prim_kruskal" },
        },
      },
      matrices: {
        id: "matrices", title: "Matrices", prompt: "Seleccione una matriz", svgKey: "cat_matrices",
        subtopics: {
          adyacencia: { id: "adyacencia", title: "Matriz de Adyacencia", svgKey: "gr_adyacencia" },
          incidencia: { id: "incidencia", title: "Matriz de Incidencia", svgKey: "gr_incidencia" },
          costos:     { id: "costos",     title: "Matriz de Costos",     svgKey: "gr_costos" },
        },
      },
      coloreado: {
        id: "coloreado", title: "Coloreado", prompt: "Seleccione un método", svgKey: "cat_coloreado",
        subtopics: {
          vertices:  { id: "vertices",  title: "Coloreado de Vértices", svgKey: "gr_col_vertices" },
          cromatico: { id: "cromatico", title: "Número Cromático",      svgKey: "gr_cromatico" },
        },
      },
      conjuntos: {
        id: "conjuntos", title: "Conjuntos", prompt: "Seleccione un conjunto", svgKey: "cat_conjuntos",
        subtopics: {
          independientes: { id: "independientes", title: "Conjuntos Independientes", svgKey: "gr_independientes" },
          dominantes:     { id: "dominantes",     title: "Conjuntos Dominantes",     svgKey: "gr_dominantes" },
        },
      },
    },
  },
};

// =========================================================================
// Estado de navegación.
// =========================================================================
const state = {
  view: "home", // home | branch | category | workspace
  branchId: null,
  categoryId: null,
  subtopicId: null,
  drawerOpen: false,
  expandedNodes: { busquedas: true, grafos: true },
};

// Limpieza del módulo actualmente montado (para detener temporizadores).
let activeCleanup = null;

import { getTopicIllustration } from "./illustrations.js";

const appEl = document.getElementById("app");
const drawer = document.getElementById("treeDrawer");
const overlay = document.getElementById("drawerOverlay");

// =========================================================================
// Navegación
// =========================================================================
function toggleDrawer(open) {
  state.drawerOpen = typeof open === "boolean" ? open : !state.drawerOpen;
  if (state.drawerOpen) {
    renderDrawerTree();
    drawer.classList.remove("-translate-x-full");
    overlay.classList.remove("opacity-0", "pointer-events-none");
  } else {
    drawer.classList.add("-translate-x-full");
    overlay.classList.add("opacity-0", "pointer-events-none");
  }
}

function toggleTreeNode(nodeKey) {
  state.expandedNodes[nodeKey] = !state.expandedNodes[nodeKey];
  renderDrawerTree();
}

function goHome() {
  Object.assign(state, { view: "home", branchId: null, categoryId: null, subtopicId: null });
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function selectBranch(branchId) {
  Object.assign(state, { view: "branch", branchId, categoryId: null, subtopicId: null });
  state.expandedNodes[branchId] = true;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function selectCategory(categoryId, branchId = state.branchId) {
  Object.assign(state, { view: "category", branchId, categoryId, subtopicId: null });
  state.expandedNodes[branchId] = true;
  state.expandedNodes[`${branchId}.${categoryId}`] = true;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function selectSubtopic(subtopicId, categoryId = state.categoryId, branchId = state.branchId) {
  Object.assign(state, { view: "workspace", branchId, categoryId, subtopicId });
  state.expandedNodes[branchId] = true;
  state.expandedNodes[`${branchId}.${categoryId}`] = true;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function goBackOneStep() {
  if (state.view === "workspace") selectCategory(state.categoryId, state.branchId);
  else if (state.view === "category") selectBranch(state.branchId);
  else if (state.view === "branch") goHome();
}

// Exponer para los onclick inline del HTML generado.
window.__nav = { goHome, selectBranch, selectCategory, selectSubtopic, goBackOneStep, toggleDrawer, toggleTreeNode };

window.addEventListener("keydown", (e) => { if (e.key === "Escape" && state.drawerOpen) toggleDrawer(false); });
document.getElementById("drawerClose").addEventListener("click", () => toggleDrawer(false));
overlay.addEventListener("click", () => toggleDrawer(false));

// =========================================================================
// Drawer (árbol jerárquico)
// =========================================================================
function renderDrawerTree() {
  const container = document.getElementById("drawerTreeContent");
  if (!container) return;
  const isHome = state.view === "home";
  let html = `
    <button onclick="__nav.toggleDrawer(false);__nav.goHome()"
      class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-sm font-semibold transition-all ${isHome ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md" : "text-slate-300 hover:bg-slate-800 hover:text-white"}">
      <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10.5L12 3l9 7.5M5 9.5V20a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V9.5"/></svg>
      <span>Inicio</span>
    </button>
    <div class="pl-3 pt-1 space-y-2 drawer-tree-line">`;

  Object.values(TREE_DATA).forEach((branch) => {
    const isBlue = branch.theme === "blue";
    const expanded = !!state.expandedNodes[branch.id];
    const selected = state.view === "branch" && state.branchId === branch.id;
    const dot = isBlue ? "bg-cyan-400" : "bg-emerald-400";
    const activeCls = isBlue ? "bg-blue-600/25 text-cyan-300 border border-blue-500/40" : "bg-teal-600/25 text-emerald-300 border border-teal-500/40";
    html += `
      <div class="pl-3 drawer-tree-node">
        <div class="flex items-center gap-1 rounded-xl transition-colors ${selected ? activeCls : "hover:bg-slate-800/80"}">
          <button onclick="event.stopPropagation();__nav.toggleTreeNode('${branch.id}')" class="p-2 text-slate-400 hover:text-white transition-transform ${expanded ? "rotate-90" : ""}">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
          </button>
          <button onclick="__nav.toggleDrawer(false);__nav.selectBranch('${branch.id}')" class="flex-1 flex items-center gap-2 py-2 pr-3 text-left text-sm font-bold ${selected ? "text-white" : "text-slate-200"}">
            <span class="w-2 h-2 rounded-full ${dot} shrink-0"></span><span>${branch.title}</span>
          </button>
        </div>
        ${expanded ? `<div class="pl-4 mt-1.5 space-y-1.5 drawer-tree-line">${Object.values(branch.categories).map((cat) => {
          const catKey = `${branch.id}.${cat.id}`;
          const catExp = !!state.expandedNodes[catKey];
          const catSel = state.view === "category" && state.branchId === branch.id && state.categoryId === cat.id;
          const activeCat = isBlue ? "bg-blue-500/20 text-white border border-blue-400/30" : "bg-teal-500/20 text-white border border-teal-400/30";
          return `
            <div class="pl-3 drawer-tree-node">
              <div class="flex items-center gap-1 rounded-lg transition-colors ${catSel ? activeCat : "hover:bg-slate-800/70"}">
                <button onclick="event.stopPropagation();__nav.toggleTreeNode('${catKey}')" class="p-1.5 text-slate-400 hover:text-white transition-transform ${catExp ? "rotate-90" : ""}">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
                <button onclick="__nav.toggleDrawer(false);__nav.selectCategory('${cat.id}','${branch.id}')" class="flex-1 py-1.5 pr-2 text-left text-xs font-semibold ${catSel ? "text-white" : "text-slate-300"}">${cat.title}</button>
              </div>
              ${catExp ? `<div class="pl-4 mt-1 space-y-1 drawer-tree-line">${Object.values(cat.subtopics).map((sub) => {
                const subSel = state.view === "workspace" && state.branchId === branch.id && state.categoryId === cat.id && state.subtopicId === sub.id;
                const activeSub = isBlue ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm" : "bg-gradient-to-r from-teal-600 to-emerald-500 text-white font-semibold shadow-sm";
                const soon = sub.module ? "" : ` <span class="text-[9px] text-slate-500">(pronto)</span>`;
                return `<div class="pl-3 drawer-tree-node"><button onclick="__nav.toggleDrawer(false);__nav.selectSubtopic('${sub.id}','${cat.id}','${branch.id}')" class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-all ${subSel ? activeSub : "text-slate-400 hover:text-white hover:bg-slate-800/70"}">${sub.title}${soon}</button></div>`;
              }).join("")}</div>` : ""}
            </div>`;
        }).join("")}</div>` : ""}
      </div>`;
  });
  html += `</div>`;
  container.innerHTML = html;
}

// =========================================================================
// Barra superior
// =========================================================================
function renderTopNavigation() {
  const branch = state.branchId ? TREE_DATA[state.branchId] : null;
  const category = branch && state.categoryId ? branch.categories[state.categoryId] : null;
  const subtopic = category && state.subtopicId ? category.subtopics[state.subtopicId] : null;
  const isBlue = !branch || branch.theme === "blue";

  const crumbs = [{ label: "Inicio", active: state.view === "home", onClick: "__nav.goHome()" }];
  if (branch) crumbs.push({ label: branch.title, active: state.view === "branch", onClick: `__nav.selectBranch('${branch.id}')` });
  if (category) crumbs.push({ label: category.title, active: state.view === "category", onClick: `__nav.selectCategory('${category.id}','${branch.id}')` });
  if (subtopic) crumbs.push({ label: subtopic.title, active: state.view === "workspace", onClick: "" });

  return `
    <header class="sticky top-0 z-30 shadow-soft">
      <div class="bg-navy-900 text-white border-b border-slate-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <button onclick="__nav.toggleDrawer(true)" class="p-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700 transition-all active:scale-95 shrink-0" aria-label="Abrir árbol de temas" title="Abrir árbol de temas">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>
            ${state.view === "home" ? `
              <div class="flex items-center gap-2.5 truncate">
                <span class="hidden sm:inline-block w-2 h-2 rounded-full bg-cyan-400"></span>
                <span class="font-display font-bold text-sm sm:text-base tracking-tight text-white truncate">Graficador de arreglos, árboles y grafos</span>
              </div>` : `
              <nav class="flex items-center gap-1.5 sm:gap-2 overflow-x-auto custom-scroll py-1">
                ${crumbs.map((c, i) => `${i > 0 ? `<span class="text-slate-500 text-xs select-none">/</span>` : ""}${c.active ? `<span class="text-xs sm:text-sm font-bold ${isBlue ? "text-cyan-300" : "text-emerald-300"} whitespace-nowrap">${c.label}</span>` : `<button onclick="${c.onClick}" class="text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap">${c.label}</button>`}`).join("")}
              </nav>`}
          </div>
          <div class="flex items-center shrink-0">
            ${state.view !== "home" ? `<button onclick="__nav.goBackOneStep()" class="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-white text-navy-900 hover:bg-blue-50 font-semibold text-xs sm:text-sm shadow-sm transition-all active:scale-95"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"/></svg><span>Devolverse</span></button>` : ""}
          </div>
        </div>
      </div>
      ${(state.view === "category" || state.view === "workspace") && category ? `
        <div class="bg-white/95 backdrop-blur-md border-b border-slate-200/90">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-start sm:justify-center overflow-x-auto custom-scroll">
            <div class="flex items-center gap-2 sm:gap-3">
              ${Object.values(category.subtopics).map((sub) => {
                const active = state.subtopicId === sub.id;
                const pill = isBlue ? "pill-active-busquedas text-white font-semibold" : "pill-active-grafos text-white font-semibold";
                return `<button onclick="__nav.selectSubtopic('${sub.id}')" class="px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm whitespace-nowrap transition-all ${active ? pill : "text-slate-600 hover:text-navy-900 hover:bg-slate-100 font-medium"}">${sub.title}</button>`;
              }).join("")}
            </div>
          </div>
        </div>` : ""}
    </header>`;
}

// =========================================================================
// Tarjetas y vistas
// =========================================================================
function renderVisualCard({ title, svgKey, theme = "blue", onClick, large = false, extraClass = "" }) {
  const hoverRing = theme === "blue" ? "hover:border-blue-400 hover:shadow-card-blue" : "hover:border-teal-400 hover:shadow-card-teal";
  const titleHover = theme === "blue" ? "group-hover:text-blue-700" : "group-hover:text-teal-700";
  return `
    <button onclick="${onClick}" class="visual-card group bg-white rounded-2xl border border-slate-200 shadow-card ${hoverRing} overflow-hidden flex flex-col text-center focus:outline-none focus:ring-4 ${theme === "blue" ? "focus:ring-blue-200" : "focus:ring-teal-200"} ${extraClass || "w-full"}">
      <div class="w-full ${large ? "p-5 pb-3" : "p-4 pb-2"}">
        <div class="w-full aspect-[16/10] rounded-xl overflow-hidden bg-slate-50 flex items-center justify-center"><div class="card-svg w-full h-full">${getTopicIllustration(svgKey)}</div></div>
      </div>
      <div class="px-4 ${large ? "py-5" : "py-4"} flex-1 flex items-center justify-center">
        <h3 class="font-display font-bold ${large ? "text-xl sm:text-2xl" : "text-base sm:text-lg"} text-navy-900 ${titleHover} transition-colors tracking-tight">${title}</h3>
      </div>
    </button>`;
}

function renderHomeView() {
  return `
    <main class="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12 sm:py-16 animate-view">
      <div class="text-center mb-10 sm:mb-12"><h1 class="font-display text-3xl sm:text-5xl font-extrabold text-navy-900 tracking-tight">Graficador de arreglos, árboles y grafos</h1></div>
      <div class="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-7 sm:gap-9">
        ${Object.values(TREE_DATA).map((b) => renderVisualCard({ title: b.title, svgKey: b.svgKey, theme: b.theme, onClick: `__nav.selectBranch('${b.id}')`, large: true })).join("")}
      </div>
    </main>`;
}

function renderBranchView() {
  const branch = TREE_DATA[state.branchId];
  const cats = Object.values(branch.categories);
  const many = cats.length > 3;
  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12 animate-view">
      <div class="text-center mb-9"><h2 class="font-display text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">${branch.title}</h2></div>
      ${many ? `
        <div class="flex flex-wrap justify-center gap-6">
          ${cats.map((c) => renderVisualCard({ title: c.title, svgKey: c.svgKey, theme: branch.theme, onClick: `__nav.selectCategory('${c.id}')`, extraClass: "w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)]" })).join("")}
        </div>` : `
        <div class="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
          ${cats.map((c) => renderVisualCard({ title: c.title, svgKey: c.svgKey, theme: branch.theme, onClick: `__nav.selectCategory('${c.id}')` })).join("")}
        </div>`}
    </main>`;
}

function renderCategoryView() {
  const branch = TREE_DATA[state.branchId];
  const category = branch.categories[state.categoryId];
  const subs = Object.values(category.subtopics);
  const gridCols = subs.length === 2 ? "grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto"
    : subs.length === 3 ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto"
    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto";
  return `
    <main class="flex-1 w-full px-4 sm:px-6 py-10 sm:py-12 animate-view">
      <div class="text-center mb-9"><h2 class="font-display text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">${category.prompt || category.title}</h2></div>
      <div class="grid ${gridCols} gap-6">
        ${subs.map((s) => renderVisualCard({ title: s.title, svgKey: s.svgKey, theme: branch.theme, onClick: `__nav.selectSubtopic('${s.id}')` })).join("")}
      </div>
    </main>`;
}

function renderWorkspaceView() {
  const branch = TREE_DATA[state.branchId];
  const category = branch.categories[state.categoryId];
  const subtopic = category.subtopics[state.subtopicId];
  const isBlue = branch.theme === "blue";
  const hasModule = !!subtopic.module && MODULES[subtopic.module];

  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 animate-view flex flex-col gap-6">
      <section class="bg-white rounded-2xl border border-slate-200 shadow-soft flex flex-col overflow-hidden min-h-[460px]">
        <div class="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div class="flex items-center gap-2.5"><span class="w-2.5 h-2.5 rounded-full ${isBlue ? "bg-blue-500" : "bg-teal-500"}"></span><span class="text-xs font-bold uppercase tracking-wider text-slate-500">${category.title} · ${subtopic.title}</span></div>
          <span class="text-xs text-slate-400 font-medium">Área de visualización</span>
        </div>
        ${hasModule
          ? `<div id="moduleHost" class="module-host p-3 sm:p-4"></div>`
          : `<div class="flex-1 canvas-grid p-8 sm:p-10 flex flex-col items-center justify-center gap-6">
               <div class="w-full max-w-lg aspect-[16/10] rounded-2xl bg-white p-5 shadow-card border border-slate-200/80">${getTopicIllustration(subtopic.svgKey)}</div>
               <h2 class="font-display text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight text-center">${subtopic.title}</h2>
               <span class="inline-block px-3 py-1 rounded-full text-xs font-semibold border ${isBlue ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-teal-50 text-teal-700 border-teal-200"}">Próximamente</span>
             </div>`}
      </section>
    </main>`;
}

// =========================================================================
// Render maestro + montaje de módulos
// =========================================================================
function render() {
  // Limpiar el módulo anterior (temporizadores, etc.).
  if (typeof activeCleanup === "function") { activeCleanup(); activeCleanup = null; }

  let html = renderTopNavigation();
  if (state.view === "home") html += renderHomeView();
  else if (state.view === "branch") html += renderBranchView();
  else if (state.view === "category") html += renderCategoryView();
  else if (state.view === "workspace") html += renderWorkspaceView();
  appEl.innerHTML = html;

  if (state.drawerOpen) renderDrawerTree();

  // Montar el módulo real si corresponde.
  if (state.view === "workspace") {
    const branch = TREE_DATA[state.branchId];
    const subtopic = branch.categories[state.categoryId].subtopics[state.subtopicId];
    const host = document.getElementById("moduleHost");
    const fn = subtopic.module && MODULES[subtopic.module];
    if (host && fn) {
      // Contexto por subtema: el módulo de índices arranca en el modo del
      // subtema (un_nivel -> simple, multinivel -> multilevel).
      const ctx = {};
      if (subtopic.module === "index-table") {
        ctx.mode = state.subtopicId === "multinivel" ? "multilevel" : "simple";
      }
      activeCleanup = fn(host, ctx) || null;
    }
  }
}

render();
