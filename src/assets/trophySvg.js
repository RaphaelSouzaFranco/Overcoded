// SVG fiel do Troféu Smarthis "Melhores do Ano 2026"
export function createSmarthisTrophySVG(unlocked = true) {
  const uid = 't' + Math.random().toString(36).slice(2, 8);
  const starStroke = unlocked ? '#14f1a3' : '#64748b';
  const starHighlight = unlocked ? '#7bffd0' : '#94a3b8';
  const starShadow = unlocked ? '#06915f' : '#334155';
  const glow = unlocked ? `filter="url(#glow_${uid})"` : '';

  return `
  <svg viewBox="0 0 180 265" class="w-full h-full overflow-visible" xmlns="http://www.w3.org/2000/svg" aria-label="Troféu Smarthis Melhores do Ano 2026">
    <defs>
      <linearGradient id="obelisk_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#2a2f33"/>
        <stop offset="35%" stop-color="#171a1d"/>
        <stop offset="100%" stop-color="#0a0c0e"/>
      </linearGradient>
      <linearGradient id="obeliskEdge_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#3f464c"/>
        <stop offset="100%" stop-color="#15181b"/>
      </linearGradient>
      <linearGradient id="starGrad_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${starHighlight}"/>
        <stop offset="48%" stop-color="${starStroke}"/>
        <stop offset="100%" stop-color="${starShadow}"/>
      </linearGradient>
      <filter id="glow_${uid}" x="-25%" y="-25%" width="150%" height="150%">
        <feGaussianBlur stdDeviation="4" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>

    <!-- Sombra na base -->
    <ellipse cx="90" cy="252" rx="56" ry="7" fill="rgba(0,0,0,0.55)"/>

    <!-- Monólito Trapezoidal Preto com Topo Chanfrado (fiel à foto) -->
    <polygon points="62,28 98,10 105,28 140,248 40,248" fill="url(#obelisk_${uid})" stroke="#384047" stroke-width="1.5"/>
    <!-- Faceta de luz na aresta superior -->
    <polygon points="62,28 98,10 101,19 65,35" fill="url(#obeliskEdge_${uid})" opacity="0.55"/>

    <!-- Texto "Melhores do Ano 2026 >>" no centro-inferior -->
    <text x="64" y="158" fill="#e2e8f0" font-family="Inter, sans-serif" font-size="13" font-weight="500">Melhores</text>
    <text x="64" y="173" fill="#e2e8f0" font-family="Inter, sans-serif" font-size="13" font-weight="500">do Ano</text>
    <text x="64" y="191" fill="#ffffff" font-family="Inter, sans-serif" font-size="13.5" font-weight="800" letter-spacing="0.5">2026 »</text>

    <!-- Logo Smarthis na base do troféu -->
    <g transform="translate(59, 224)">
      <text x="0" y="11" fill="#f8fafc" font-family="Inter, sans-serif" font-size="13" font-weight="800" letter-spacing="-0.4">smarthis</text>
      <path d="M56,-3 H65 V6 H62.4 V-0.4 H56 Z" fill="${starStroke}"/>
      <path d="M52,1 H61 V10 H58.4 V3.6 H52 Z" fill="${starStroke}"/>
    </g>

    <!-- Estrela 3D Vazada Esmeralda Smarthis sobreposta ao monólito -->
    <g ${glow}>
      <!-- Camada traseira 3D de profundidade -->
      <polygon
        points="90,34 109,81 160,84 120,115 134,164 90,135 46,164 60,115 20,84 71,81"
        fill="none"
        stroke="${starShadow}"
        stroke-width="13"
        stroke-linejoin="round"
        transform="translate(2, 4)"
      />
      <!-- Estrela frontal vibrante -->
      <polygon
        points="90,34 109,81 160,84 120,115 134,164 90,135 46,164 60,115 20,84 71,81"
        fill="none"
        stroke="url(#starGrad_${uid})"
        stroke-width="11"
        stroke-linejoin="round"
      />
      <!-- Brilho fino nas quinas -->
      <polygon
        points="90,34 109,81 160,84 120,115 134,164 90,135 46,164 60,115 20,84 71,81"
        fill="none"
        stroke="${starHighlight}"
        stroke-width="2"
        stroke-linejoin="round"
        opacity="0.7"
      />
    </g>
  </svg>`;
}
