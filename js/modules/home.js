/**
 * home.js — Página de inicio / índice del aplicativo.
 */

export function renderHome(container) {
  container.innerHTML = `
    <section class="panel">
      <h2>Bienvenido al Graficador de arreglos, árboles y grafos</h2>
      <p>
        Un aplicativo educativo para aprender <strong>algoritmos de búsqueda</strong>
        y <strong>grafos</strong> mediante visualizaciones interactivas paso a paso.
        Pensado para estudiantes universitarios: cada módulo combina la animación
        y el análisis de complejidad.
      </p>

      <h3>Módulos disponibles</h3>
      <div class="grid-2">
        <div class="panel" style="margin:0;">
          <h3 style="margin-top:0;">Búsqueda secuencial y binaria</h3>
          <p>Visualización paso a paso de la búsqueda secuencial y binaria sobre un arreglo.</p>
          <button class="btn" data-goto="sequential-binary">Abrir módulo →</button>
        </div>
        <div class="panel" style="margin:0;">
          <h3 style="margin-top:0;">Hashing y colisiones</h3>
          <p>Tabla hash interactiva: funciones (módulo, cuadrado, truncamiento, binaria) y colisiones (encadenamiento, sondeo lineal, arreglos anidados).</p>
          <button class="btn" data-goto="hashing">Abrir módulo →</button>
        </div>
        <div class="panel" style="margin:0;">
          <h3 style="margin-top:0;">Árboles digitales</h3>
          <p>Árbol de búsqueda digital (DST) y trie por residuos: inserción y búsqueda por los bits de la clave, paso a paso.</p>
          <button class="btn" data-goto="digital-trees">Abrir módulo →</button>
        </div>
        <div class="panel" style="margin:0;">
          <h3 style="margin-top:0;">Residuos múltiple</h3>
          <p>Trie R-ario: ramifica por grupos de 2 bits (4 hijos por nodo), con inserción, búsqueda y eliminación animadas.</p>
          <button class="btn" data-goto="multi-residue">Abrir módulo →</button>
        </div>
        <div class="panel" style="margin:0;">
          <h3 style="margin-top:0;">Tablas de índices</h3>
          <p>Índice disperso simple y multinivel sobre un área de datos ordenada, con conteo de accesos.</p>
          <button class="btn" data-goto="index-table">Abrir módulo →</button>
        </div>
        <div class="panel" style="margin:0;">
          <h3 style="margin-top:0;">Método de la rejilla</h3>
          <p>Puntos 2D en una cuadrícula: cada punto cae en su celda y la búsqueda revisa solo esa celda.</p>
          <button class="btn" data-goto="grid">Abrir módulo →</button>
        </div>
        <div class="panel" style="margin:0;">
          <h3 style="margin-top:0;">Árboles 2D (k-d tree)</h3>
          <p>Árbol que alterna el eje de comparación (X, Y) por nivel, con el plano y sus particiones.</p>
          <button class="btn" data-goto="kdtree">Abrir módulo →</button>
        </div>
        <div class="panel" style="margin:0; opacity:0.6;">
          <h3 style="margin-top:0;">Grafos</h3>
          <p>Grafos y árboles editables, recorridos y más. En construcción.</p>
          <button class="btn secondary" disabled>Próximamente</button>
        </div>
      </div>

      <h3>¿Cómo usarlo?</h3>
      <p>
        Elige un módulo en la barra superior. Dentro podrás modificar los datos,
        ejecutar el algoritmo paso a paso (adelante/atrás), ajustar la velocidad y
        leer la explicación teórica mientras observas la animación.
      </p>
    </section>
  `;

  container.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelector(`.nav-item[data-module="${btn.dataset.goto}"]`)
        ?.click();
    });
  });
}
