/**
 * illustrations.js — Biblioteca de ilustraciones SVG para las tarjetas de temas.
 * (Reutilizadas de la maqueta de diseño; viewBox 320x200.)
 */

export function getTopicIllustration(key, cls = "w-full h-full") {
  const svgs = {
    root_busquedas: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="url(#bgBusq)"/>
        <defs>
          <linearGradient id="bgBusq" x1="0" y1="0" x2="320" y2="200" gradientUnits="userSpaceOnUse"><stop stop-color="#EFF6FF"/><stop offset="1" stop-color="#ECFEFF"/></linearGradient>
          <linearGradient id="lupaGrad" x1="150" y1="50" x2="235" y2="140" gradientUnits="userSpaceOnUse"><stop stop-color="#2563EB"/><stop offset="1" stop-color="#06B6D4"/></linearGradient>
        </defs>
        <rect x="26" y="76" width="44" height="48" rx="10" fill="#FFFFFF" stroke="#BFDBFE" stroke-width="2"/><text x="48" y="106" text-anchor="middle" fill="#64748B" font-size="14" font-weight="700">12</text>
        <rect x="80" y="76" width="44" height="48" rx="10" fill="#FFFFFF" stroke="#BFDBFE" stroke-width="2"/><text x="102" y="106" text-anchor="middle" fill="#64748B" font-size="14" font-weight="700">29</text>
        <rect x="134" y="70" width="52" height="60" rx="12" fill="#2563EB" stroke="#1D4ED8" stroke-width="2.5"/><text x="160" y="106" text-anchor="middle" fill="#FFFFFF" font-size="17" font-weight="800">42</text>
        <rect x="196" y="76" width="44" height="48" rx="10" fill="#FFFFFF" stroke="#BFDBFE" stroke-width="2"/><text x="218" y="106" text-anchor="middle" fill="#64748B" font-size="14" font-weight="700">65</text>
        <rect x="250" y="76" width="44" height="48" rx="10" fill="#FFFFFF" stroke="#BFDBFE" stroke-width="2"/><text x="272" y="106" text-anchor="middle" fill="#64748B" font-size="14" font-weight="700">88</text>
        <circle cx="164" cy="98" r="44" fill="#06B6D4" fill-opacity="0.12" stroke="url(#lupaGrad)" stroke-width="6"/>
        <path d="M196 130 L226 160" stroke="#0F172A" stroke-width="10" stroke-linecap="round"/><path d="M196 130 L226 160" stroke="#2563EB" stroke-width="5" stroke-linecap="round"/>
      </svg>`,
    root_grafos: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="url(#bgGraf)"/>
        <defs><linearGradient id="bgGraf" x1="0" y1="0" x2="320" y2="200" gradientUnits="userSpaceOnUse"><stop stop-color="#F0FDFA"/><stop offset="1" stop-color="#F5F3FF"/></linearGradient></defs>
        <line x1="68" y1="104" x2="132" y2="52" stroke="#0D9488" stroke-width="3"/><line x1="68" y1="104" x2="140" y2="148" stroke="#94A3B8" stroke-width="2.5"/>
        <line x1="132" y1="52" x2="214" y2="62" stroke="#7C3AED" stroke-width="3"/><line x1="140" y1="148" x2="214" y2="62" stroke="#10B981" stroke-width="3"/><line x1="140" y1="148" x2="252" y2="124" stroke="#0D9488" stroke-width="3"/><line x1="214" y1="62" x2="252" y2="124" stroke="#7C3AED" stroke-width="3"/>
        <circle cx="68" cy="104" r="15" fill="#0D9488" stroke="#FFFFFF" stroke-width="3"/><circle cx="132" cy="52" r="14" fill="#0F172A" stroke="#FFFFFF" stroke-width="3"/><circle cx="140" cy="148" r="14" fill="#14B8A6" stroke="#FFFFFF" stroke-width="3"/><circle cx="214" cy="62" r="16" fill="#7C3AED" stroke="#FFFFFF" stroke-width="3"/><circle cx="252" cy="124" r="15" fill="#10B981" stroke="#FFFFFF" stroke-width="3"/>
        <text x="68" y="108" text-anchor="middle" fill="#FFFFFF" font-size="11" font-weight="800">A</text><text x="132" y="56" text-anchor="middle" fill="#FFFFFF" font-size="11" font-weight="800">B</text><text x="140" y="152" text-anchor="middle" fill="#FFFFFF" font-size="11" font-weight="800">C</text><text x="214" y="66" text-anchor="middle" fill="#FFFFFF" font-size="11" font-weight="800">D</text><text x="252" y="128" text-anchor="middle" fill="#FFFFFF" font-size="11" font-weight="800">E</text>
      </svg>`,
    cat_internas: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#EFF6FF"/>
        <rect x="66" y="52" width="188" height="96" rx="16" fill="#0F172A" stroke="#2563EB" stroke-width="2.5"/>
        <text x="160" y="75" text-anchor="middle" fill="#38BDF8" font-size="10" font-weight="800" letter-spacing="1.5">MEMORIA RAM</text>
        <rect x="82" y="88" width="32" height="36" rx="7" fill="#1E293B" stroke="#334155"/><rect x="122" y="88" width="32" height="36" rx="7" fill="#1E293B" stroke="#334155"/><rect x="162" y="88" width="32" height="36" rx="7" fill="#06B6D4" stroke="#E0F2FE" stroke-width="2"/><rect x="202" y="88" width="32" height="36" rx="7" fill="#1E293B" stroke="#334155"/>
        <text x="98" y="110" text-anchor="middle" fill="#94A3B8" font-size="11" font-weight="700">04</text><text x="138" y="110" text-anchor="middle" fill="#94A3B8" font-size="11" font-weight="700">15</text><text x="178" y="110" text-anchor="middle" fill="#0F172A" font-size="12" font-weight="800">27</text><text x="218" y="110" text-anchor="middle" fill="#94A3B8" font-size="11" font-weight="700">39</text>
      </svg>`,
    cat_indices: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#EEF2FF"/>
        <rect x="38" y="42" width="90" height="118" rx="12" fill="#0F172A"/><text x="83" y="62" text-anchor="middle" fill="#38BDF8" font-size="10" font-weight="800">ÍNDICE</text>
        <rect x="48" y="72" width="70" height="20" rx="5" fill="#1E293B"/><rect x="48" y="98" width="70" height="20" rx="5" fill="#2563EB"/><rect x="48" y="124" width="70" height="20" rx="5" fill="#1E293B"/>
        <path d="M128 108 H188" stroke="#2563EB" stroke-width="3"/><polygon points="186,102 196,108 186,114" fill="#2563EB"/>
        <rect x="196" y="46" width="88" height="32" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/><rect x="196" y="88" width="88" height="38" rx="8" fill="#DBEAFE" stroke="#2563EB" stroke-width="2.2"/><rect x="196" y="134" width="88" height="32" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
      </svg>`,
    cat_arboles_busq: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#EEF2FF"/>
        <line x1="160" y1="44" x2="96" y2="100" stroke="#2563EB" stroke-width="3"/><line x1="160" y1="44" x2="224" y2="100" stroke="#2563EB" stroke-width="3"/>
        <line x1="96" y1="100" x2="60" y2="152" stroke="#06B6D4" stroke-width="2.5"/><line x1="96" y1="100" x2="132" y2="152" stroke="#06B6D4" stroke-width="2.5"/><line x1="224" y1="100" x2="188" y2="152" stroke="#06B6D4" stroke-width="2.5"/><line x1="224" y1="100" x2="260" y2="152" stroke="#06B6D4" stroke-width="2.5"/>
        <circle cx="160" cy="44" r="15" fill="#0F172A" stroke="#FFF" stroke-width="3"/><circle cx="96" cy="100" r="13" fill="#2563EB" stroke="#FFF" stroke-width="2.5"/><circle cx="224" cy="100" r="13" fill="#2563EB" stroke="#FFF" stroke-width="2.5"/>
        <circle cx="60" cy="152" r="11" fill="#06B6D4" stroke="#FFF" stroke-width="2.5"/><circle cx="132" cy="152" r="11" fill="#06B6D4" stroke="#FFF" stroke-width="2.5"/><circle cx="188" cy="152" r="11" fill="#06B6D4" stroke="#FFF" stroke-width="2.5"/><circle cx="260" cy="152" r="11" fill="#06B6D4" stroke="#FFF" stroke-width="2.5"/>
      </svg>`,
    int_secuencial: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#EFF6FF"/>
        <path d="M164 72 Q190 46 216 72" stroke="#2563EB" stroke-width="3" fill="none"/><polygon points="212,68 220,76 218,64" fill="#2563EB"/>
        <rect x="30" y="84" width="44" height="48" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><rect x="84" y="84" width="44" height="48" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><rect x="138" y="84" width="44" height="48" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><rect x="192" y="80" width="48" height="56" rx="11" fill="#2563EB" stroke="#1E40AF" stroke-width="2.5"/><rect x="250" y="84" width="40" height="48" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2"/>
        <text x="52" y="113" text-anchor="middle" fill="#64748B" font-size="14" font-weight="700">9</text><text x="106" y="113" text-anchor="middle" fill="#64748B" font-size="14" font-weight="700">21</text><text x="160" y="113" text-anchor="middle" fill="#64748B" font-size="14" font-weight="700">14</text><text x="216" y="114" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800">42</text><text x="270" y="113" text-anchor="middle" fill="#94A3B8" font-size="14" font-weight="700">7</text>
      </svg>`,
    int_binaria: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#EEF2FF"/>
        <line x1="160" y1="30" x2="160" y2="170" stroke="#4F46E5" stroke-width="2" stroke-dasharray="4 4"/>
        <rect x="26" y="80" width="38" height="44" rx="8" fill="#E2E8F0" opacity="0.65"/><rect x="70" y="80" width="38" height="44" rx="8" fill="#E2E8F0" opacity="0.65"/><rect x="114" y="80" width="38" height="44" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="2"/><rect x="140" y="72" width="40" height="60" rx="10" fill="#4F46E5" stroke="#312E81" stroke-width="2.5"/><rect x="186" y="80" width="38" height="44" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="2"/><rect x="230" y="80" width="38" height="44" rx="8" fill="#FFFFFF" stroke="#93C5FD" stroke-width="2"/>
        <text x="160" y="108" text-anchor="middle" fill="#FFFFFF" font-size="15" font-weight="800">50</text>
        <path d="M160 40 V62" stroke="#06B6D4" stroke-width="3.5" stroke-linecap="round"/><polygon points="154,60 166,60 160,69" fill="#06B6D4"/>
      </svg>`,
    int_hash: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#F0F9FF"/>
        <rect x="100" y="72" width="76" height="56" rx="14" fill="#0F172A" stroke="#2563EB" stroke-width="2.5"/><text x="138" y="105" text-anchor="middle" fill="#38BDF8" font-size="16" font-weight="800">h(k)</text>
        <rect x="22" y="48" width="46" height="28" rx="7" fill="#FFFFFF" stroke="#38BDF8" stroke-width="2"/><text x="45" y="66" text-anchor="middle" fill="#0F172A" font-size="11" font-weight="800">K1</text>
        <path d="M176 92 C198 92 198 58 218 58" stroke="#06B6D4" stroke-width="2.8"/><path d="M176 108 C198 108 198 138 218 138" stroke="#2563EB" stroke-width="2.8"/>
        <rect x="220" y="42" width="76" height="28" rx="7" fill="#06B6D4"/><rect x="220" y="76" width="76" height="26" rx="7" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/><rect x="220" y="108" width="76" height="26" rx="7" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/><rect x="220" y="140" width="76" height="28" rx="7" fill="#2563EB"/>
      </svg>`,
    int_residuos: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#EEF2FF"/>
        <line x1="160" y1="44" x2="96" y2="96" stroke="#2563EB" stroke-width="2.8"/><line x1="160" y1="44" x2="224" y2="96" stroke="#94A3B8" stroke-width="2.5"/><line x1="96" y1="96" x2="134" y2="152" stroke="#06B6D4" stroke-width="3"/><line x1="96" y1="96" x2="58" y2="152" stroke="#94A3B8" stroke-width="2.5"/>
        <circle cx="122" cy="64" r="10" fill="#2563EB"/><text x="122" y="68" text-anchor="middle" fill="#FFF" font-size="10" font-weight="800">0</text><circle cx="198" cy="64" r="10" fill="#64748B"/><text x="198" y="68" text-anchor="middle" fill="#FFF" font-size="10" font-weight="800">1</text>
        <circle cx="160" cy="42" r="14" fill="#0F172A"/><circle cx="96" cy="96" r="14" fill="#2563EB"/><circle cx="224" cy="96" r="14" fill="#FFFFFF" stroke="#64748B" stroke-width="2"/>
        <rect x="112" y="142" width="44" height="26" rx="7" fill="#06B6D4"/><text x="134" y="159" text-anchor="middle" fill="#FFF" font-size="11" font-weight="800">010</text>
      </svg>`,
    idx_un_nivel: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#EFF6FF"/>
        <rect x="42" y="44" width="84" height="114" rx="12" fill="#2563EB"/><text x="84" y="68" text-anchor="middle" fill="#DBEAFE" font-size="10" font-weight="800">ÍNDICE</text>
        <rect x="52" y="78" width="64" height="18" rx="4" fill="#FFFFFF"/><rect x="52" y="102" width="64" height="18" rx="4" fill="#38BDF8"/><rect x="52" y="126" width="64" height="18" rx="4" fill="#FFFFFF"/>
        <path d="M126 111 H184" stroke="#0F172A" stroke-width="2.5"/><polygon points="182,106 192,111 182,116" fill="#06B6D4"/>
        <rect x="192" y="44" width="88" height="114" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><rect x="202" y="101" width="68" height="20" rx="5" fill="#CFFAFE" stroke="#06B6D4" stroke-width="1.8"/><text x="236" y="64" text-anchor="middle" fill="#64748B" font-size="10" font-weight="800">DATOS</text>
      </svg>`,
    idx_multinivel: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#EEF2FF"/>
        <rect x="22" y="72" width="64" height="56" rx="10" fill="#0F172A"/><text x="54" y="104" text-anchor="middle" fill="#38BDF8" font-size="10" font-weight="800">RAÍZ</text>
        <path d="M86 90 L122 64 M86 110 L122 136" stroke="#4F46E5" stroke-width="2.5"/>
        <rect x="122" y="38" width="66" height="50" rx="10" fill="#4F46E5"/><rect x="122" y="112" width="66" height="50" rx="10" fill="#2563EB"/>
        <rect x="224" y="30" width="74" height="28" rx="7" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/><rect x="224" y="68" width="74" height="28" rx="7" fill="#CFFAFE" stroke="#06B6D4" stroke-width="2"/><rect x="224" y="106" width="74" height="28" rx="7" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/><rect x="224" y="144" width="74" height="28" rx="7" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
      </svg>`,
    cat_arboles: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#ECFDF5"/>
        <line x1="160" y1="42" x2="96" y2="96" stroke="#0D9488" stroke-width="3"/><line x1="160" y1="42" x2="224" y2="96" stroke="#0D9488" stroke-width="3"/><line x1="96" y1="96" x2="58" y2="154" stroke="#10B981" stroke-width="2.5"/><line x1="96" y1="96" x2="132" y2="154" stroke="#10B981" stroke-width="2.5"/><line x1="224" y1="96" x2="188" y2="154" stroke="#10B981" stroke-width="2.5"/><line x1="224" y1="96" x2="262" y2="154" stroke="#10B981" stroke-width="2.5"/>
        <circle cx="160" cy="42" r="15" fill="#0F172A" stroke="#FFFFFF" stroke-width="3"/><circle cx="96" cy="96" r="13" fill="#0D9488" stroke="#FFFFFF" stroke-width="2.5"/><circle cx="224" cy="96" r="13" fill="#0D9488" stroke="#FFFFFF" stroke-width="2.5"/><circle cx="58" cy="154" r="11" fill="#10B981" stroke="#FFFFFF" stroke-width="2.5"/><circle cx="132" cy="154" r="11" fill="#10B981" stroke="#FFFFFF" stroke-width="2.5"/><circle cx="188" cy="154" r="11" fill="#10B981" stroke="#FFFFFF" stroke-width="2.5"/><circle cx="262" cy="154" r="11" fill="#10B981" stroke="#FFFFFF" stroke-width="2.5"/>
      </svg>`,
    cat_operaciones: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#F0FDFA"/>
        <circle cx="160" cy="100" r="22" fill="#0F172A"/><text x="160" y="107" text-anchor="middle" fill="#2DD4BF" font-size="20" font-weight="800">∪</text>
        <circle cx="70" cy="80" r="11" fill="#0D9488"/><circle cx="70" cy="130" r="11" fill="#14B8A6"/><circle cx="250" cy="80" r="11" fill="#7C3AED"/><circle cx="250" cy="130" r="11" fill="#A78BFA"/>
        <line x1="70" y1="80" x2="70" y2="130" stroke="#0D9488" stroke-width="2.5"/><line x1="250" y1="80" x2="250" y2="130" stroke="#7C3AED" stroke-width="2.5"/>
      </svg>`,
    cat_algoritmos: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#F5F3FF"/>
        <path d="M54 104 L128 54 L206 54 L268 104" stroke="#7C3AED" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="54" cy="104" r="14" fill="#10B981" stroke="#FFF" stroke-width="3"/><circle cx="128" cy="54" r="13" fill="#7C3AED" stroke="#FFF" stroke-width="3"/><circle cx="206" cy="54" r="13" fill="#7C3AED" stroke="#FFF" stroke-width="3"/><circle cx="268" cy="104" r="14" fill="#0F172A" stroke="#FFF" stroke-width="3"/>
      </svg>`,
    cat_matrices: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#F0FDFA"/>
        <g font-size="13" font-weight="800" text-anchor="middle">
          <rect x="88" y="60" width="30" height="28" rx="5" fill="#E2E8F0"/><text x="103" y="79" fill="#64748B">0</text><rect x="124" y="60" width="30" height="28" rx="5" fill="#0D9488"/><text x="139" y="79" fill="#FFF">1</text><rect x="160" y="60" width="30" height="28" rx="5" fill="#0D9488"/><text x="175" y="79" fill="#FFF">1</text>
          <rect x="88" y="92" width="30" height="28" rx="5" fill="#0D9488"/><text x="103" y="111" fill="#FFF">1</text><rect x="124" y="92" width="30" height="28" rx="5" fill="#E2E8F0"/><text x="139" y="111" fill="#64748B">0</text><rect x="160" y="92" width="30" height="28" rx="5" fill="#0D9488"/><text x="175" y="111" fill="#FFF">1</text>
          <rect x="88" y="124" width="30" height="28" rx="5" fill="#0D9488"/><text x="103" y="143" fill="#FFF">1</text><rect x="124" y="124" width="30" height="28" rx="5" fill="#0D9488"/><text x="139" y="143" fill="#FFF">1</text><rect x="160" y="124" width="30" height="28" rx="5" fill="#E2E8F0"/><text x="175" y="143" fill="#64748B">0</text>
        </g>
        <circle cx="248" cy="70" r="12" fill="#0D9488" stroke="#FFF" stroke-width="2.5"/><circle cx="222" cy="130" r="12" fill="#7C3AED" stroke="#FFF" stroke-width="2.5"/><circle cx="278" cy="130" r="12" fill="#10B981" stroke="#FFF" stroke-width="2.5"/>
      </svg>`,
    cat_coloreado: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#FFFBEB"/>
        <line x1="90" y1="66" x2="230" y2="66" stroke="#94A3B8" stroke-width="3"/><line x1="90" y1="66" x2="160" y2="104" stroke="#94A3B8" stroke-width="3"/><line x1="230" y1="66" x2="160" y2="104" stroke="#94A3B8" stroke-width="3"/><line x1="90" y1="140" x2="160" y2="104" stroke="#94A3B8" stroke-width="3"/><line x1="230" y1="140" x2="160" y2="104" stroke="#94A3B8" stroke-width="3"/>
        <circle cx="90" cy="66" r="18" fill="#2563EB" stroke="#FFFFFF" stroke-width="3.5"/><circle cx="230" cy="66" r="18" fill="#F43F5E" stroke="#FFFFFF" stroke-width="3.5"/><circle cx="90" cy="140" r="18" fill="#10B981" stroke="#FFFFFF" stroke-width="3.5"/><circle cx="230" cy="140" r="18" fill="#2563EB" stroke="#FFFFFF" stroke-width="3.5"/><circle cx="160" cy="104" r="20" fill="#F59E0B" stroke="#FFFFFF" stroke-width="3.5"/>
      </svg>`,
    cat_conjuntos: `
      <svg viewBox="0 0 320 200" class="${cls}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="200" rx="18" fill="#F5F3FF"/>
        <ellipse cx="104" cy="100" rx="64" ry="58" fill="#0D9488" fill-opacity="0.10" stroke="#0D9488" stroke-width="2.5" stroke-dasharray="6 4"/><ellipse cx="216" cy="100" rx="64" ry="58" fill="#7C3AED" fill-opacity="0.10" stroke="#7C3AED" stroke-width="2.5" stroke-dasharray="6 4"/>
        <circle cx="88" cy="74" r="13" fill="#0D9488" stroke="#FFF" stroke-width="2.5"/><circle cx="88" cy="126" r="13" fill="#0D9488" stroke="#FFF" stroke-width="2.5"/><circle cx="160" cy="100" r="14" fill="#0F172A" stroke="#FFF" stroke-width="2.5"/><circle cx="232" cy="74" r="13" fill="#7C3AED" stroke="#FFF" stroke-width="2.5"/><circle cx="232" cy="126" r="13" fill="#7C3AED" stroke="#FFF" stroke-width="2.5"/>
      </svg>`,
  };

  // Fallback genérico para claves de grafos aún no ilustradas aquí.
  const fallback = svgs.root_grafos;
  return svgs[key] || fallback;
}
