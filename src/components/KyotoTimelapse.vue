<script setup lang="ts">
defineProps<{
  playing: boolean
  sketchMarkup: string
  roughMarkup: string
  detailMarkup: string
}>()

const subtitleChars = '4FASS K09030523+350157'.split('')
</script>

<template>
  <div class="stage" :class="{ 'is-playing': playing }">
    <!-- Layer 0: Warm anime drawing paper & drafting guides -->
    <svg
      class="layer-svg paper-layer"
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="paper-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#faf9f5" />
          <stop offset="100%" stop-color="#f2f0e8" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1280" height="720" fill="url(#paper-bg)" />
      <g class="guide-lines" stroke="#8a95a8" stroke-width="0.65" stroke-dasharray="5 5" fill="none">
        <line x1="0" y1="354" x2="1280" y2="354" />
        <line x1="640" y1="0" x2="640" y2="720" />
        <line x1="640" y1="354" x2="0" y2="690" />
        <line x1="640" y1="354" x2="1280" y2="690" />
        <line x1="640" y1="354" x2="0" y2="140" />
        <line x1="640" y1="354" x2="1280" y2="140" />
      </g>
    </svg>

    <!-- Layer 1: Stage 2 — Rough painterly flat-color SVG (6.0s - 10.0s) -->
    <div class="layer-host rough-host" aria-hidden="true" v-html="roughMarkup" />

    <!-- Layer 2: Stage 3 — High-fidelity detailed vector SVG (10.0s - 15.0s) -->
    <div class="layer-host detail-host" aria-hidden="true" v-html="detailMarkup" />

    <!-- Layer 3: Stage 1 — Crisp black-ink sketch SVG (draws 0s - 6s, softens 10.5s - 14s) -->
    <div class="layer-host sketch-host" aria-hidden="true" v-html="sketchMarkup" />

    <!-- Layer 4: Radiant Kyoto afternoon sunlight & atmospheric polish + Stage 4 Typography -->
    <svg
      class="layer-svg finish-layer"
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="2027年 京都 延时摄影矢量绘制动画"
    >
      <defs>
        <!-- Top-right afternoon sunlight bloom matching original hello-world.jpg -->
        <radialGradient id="sun-bloom" cx="0.86" cy="0.08" r="0.62">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96" />
          <stop offset="22%" stop-color="#fffbef" stop-opacity="0.72" />
          <stop offset="48%" stop-color="#faf5e6" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>

        <!-- Sky left cerulean tint & right warm glow enhancer (fades smoothly vertically, no hard seam) -->
        <radialGradient id="sky-blue-left" cx="0.12" cy="0.06" r="0.55">
          <stop offset="0%" stop-color="#5bb2ed" stop-opacity="0.26" />
          <stop offset="65%" stop-color="#9fd3f6" stop-opacity="0.08" />
          <stop offset="100%" stop-color="#9fd3f6" stop-opacity="0" />
        </radialGradient>

        <!-- Soft atmospheric mist between mountain base and far city -->
        <linearGradient id="horizon-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#d8e3f6" stop-opacity="0" />
          <stop offset="50%" stop-color="#dfe8f7" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#dfe8f7" stop-opacity="0" />
        </linearGradient>

        <filter id="sun-haze-blur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="16" />
        </filter>

        <filter id="title-shadow" x="-10%" y="-20%" width="120%" height="150%">
          <feDropShadow dx="0" dy="2" stdDeviation="4.5" flood-color="#1c2c44" flood-opacity="0.46" />
        </filter>
      </defs>

      <!-- Atmospheric sunlight & sky color-grade (12.2s - 15.0s) -->
      <g class="atmosphere-layer" pointer-events="none">
        <rect x="0" y="0" width="1280" height="420" fill="url(#sky-blue-left)" />
        <rect x="0" y="255" width="1280" height="120" fill="url(#horizon-mist)" />
        <rect
          x="0"
          y="0"
          width="1280"
          height="720"
          fill="url(#sun-bloom)"
          style="mix-blend-mode: screen"
        />
        <polygon
          points="1280,0 880,0 600,410 1280,380"
          fill="#fffdf0"
          opacity="0.18"
          filter="url(#sun-haze-blur)"
          style="mix-blend-mode: screen"
        />
      </g>

      <!-- Stage 4: Typography matching original hello-world.jpg coordinates (15.0s - 18.0s) -->
      <g class="typography-layer" filter="url(#title-shadow)">
        <text
          x="640"
          y="386"
          text-anchor="middle"
          class="title-main"
          xml:space="preserve"
        >2027年 京都</text>

        <text x="640" y="449" text-anchor="middle" class="title-sub">
          <tspan
            v-for="(ch, idx) in subtitleChars"
            :key="`sub-${idx}`"
            class="sub-char"
            :style="{ '--cd': `${16.15 + idx * 0.068}s` }"
          >{{ ch }}</tspan>
        </text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.stage {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #faf9f5;
}

.layer-svg,
.layer-host {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.layer-host :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}

/* ---------- Initial hidden states before playing ---------- */
.guide-lines {
  opacity: 0;
}

/* Stage 1: Sketch SVG ink styling */
.sketch-host {
  opacity: 0.92;
}

.sketch-host :deep(path) {
  fill: none;
  stroke: #1c222c;
  stroke-width: 1.05;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 102;
  stroke-dashoffset: 102;
  opacity: 0;
}

/* Stage 2 & Stage 3 bands start hidden & clipped */
.rough-host :deep(.svg-band),
.detail-host :deep(.svg-band) {
  opacity: 0;
  clip-path: inset(0 100% 0 0);
}

.atmosphere-layer {
  opacity: 0;
}

.title-main {
  font-family: 'Noto Sans JP', 'Hiragino Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 98px;
  font-weight: 800;
  fill: #ffffff;
  letter-spacing: 0.03em;
  opacity: 0;
}

.title-sub {
  font-family: 'Space Grotesk', 'Noto Sans JP', 'Segoe UI', sans-serif;
  font-size: 31px;
  font-weight: 700;
  fill: #ffffff;
  letter-spacing: 0.075em;
}

.sub-char {
  opacity: 0;
}

/* ========================================================= */
/* ACTIVE TIMELINE (~18s total)                              */
/* Phase 1: 0.0s - 6.0s   Black-ink sketch (5 depth bands)   */
/* Phase 2: 6.0s - 10.0s  Rough flat-color blocking          */
/* Phase 3: 10.0s - 15.0s Detailed vector painting & light   */
/* Phase 4: 15.0s - 18.0s Typography reveal                  */
/* ========================================================= */

.is-playing .guide-lines {
  animation: guide-pulse 3.2s ease-out 0.05s forwards;
}

/* Phase 1: Black ink drawing by depth band (0s -> 6s) */
.is-playing .sketch-host :deep(.band-0 path) {
  animation: draw-ink 1.5s cubic-bezier(0.32, 0.02, 0.25, 1) 0.1s forwards;
}
.is-playing .sketch-host :deep(.band-1 path) {
  animation: draw-ink 1.7s cubic-bezier(0.32, 0.02, 0.25, 1) 0.8s forwards;
}
.is-playing .sketch-host :deep(.band-2 path) {
  animation: draw-ink 2.2s cubic-bezier(0.32, 0.02, 0.25, 1) 1.7s forwards;
}
.is-playing .sketch-host :deep(.band-3 path) {
  animation: draw-ink 1.8s cubic-bezier(0.32, 0.02, 0.25, 1) 3.1s forwards;
}
.is-playing .sketch-host :deep(.band-4 path) {
  animation: draw-ink 1.9s cubic-bezier(0.32, 0.02, 0.25, 1) 4.1s forwards;
}

/* Soften ink lines during Phase 3 so detailed vector colors shine */
.is-playing .sketch-host {
  animation: soften-ink 3.4s ease-in-out 10.6s forwards;
}

/* Phase 2: Rough painterly color sweep (6.0s -> 10.0s) */
.is-playing .rough-host :deep(.band-0) {
  animation: wipe-reveal 1.1s cubic-bezier(0.22, 0.61, 0.36, 1) 6.0s forwards;
}
.is-playing .rough-host :deep(.band-1) {
  animation: wipe-reveal 1.15s cubic-bezier(0.22, 0.61, 0.36, 1) 6.65s forwards;
}
.is-playing .rough-host :deep(.band-2) {
  animation: wipe-reveal 1.25s cubic-bezier(0.22, 0.61, 0.36, 1) 7.35s forwards;
}
.is-playing .rough-host :deep(.band-3) {
  animation: wipe-reveal 1.15s cubic-bezier(0.22, 0.61, 0.36, 1) 8.15s forwards;
}
.is-playing .rough-host :deep(.band-4) {
  animation: wipe-reveal 1.2s cubic-bezier(0.22, 0.61, 0.36, 1) 8.8s forwards;
}

/* Phase 3: High-fidelity detailed vector painting (10.0s -> 14.8s) */
.is-playing .detail-host :deep(.band-0) {
  animation: wipe-reveal 1.25s cubic-bezier(0.22, 0.61, 0.36, 1) 10.0s forwards;
}
.is-playing .detail-host :deep(.band-1) {
  animation: wipe-reveal 1.3s cubic-bezier(0.22, 0.61, 0.36, 1) 10.75s forwards;
}
.is-playing .detail-host :deep(.band-2) {
  animation: wipe-reveal 1.5s cubic-bezier(0.22, 0.61, 0.36, 1) 11.55s forwards;
}
.is-playing .detail-host :deep(.band-3) {
  animation: wipe-reveal 1.35s cubic-bezier(0.22, 0.61, 0.36, 1) 12.55s forwards;
}
.is-playing .detail-host :deep(.band-4) {
  animation: wipe-reveal 1.45s cubic-bezier(0.22, 0.61, 0.36, 1) 13.35s forwards;
}

.is-playing .atmosphere-layer {
  animation: fade-in 2.4s ease-out 12.4s forwards;
}

/* Phase 4: Typography reveal (15.0s -> 18.0s) */
.is-playing .title-main {
  animation: title-emerge 1.45s cubic-bezier(0.16, 1, 0.3, 1) 15.0s forwards;
}

.is-playing .sub-char {
  animation: fade-in 0.38s ease-out var(--cd, 16.2s) forwards;
}

/* ---------- Keyframes ---------- */
@keyframes guide-pulse {
  0% {
    opacity: 0;
  }
  18% {
    opacity: 0.4;
  }
  70% {
    opacity: 0.22;
  }
  100% {
    opacity: 0;
  }
}

@keyframes draw-ink {
  0% {
    opacity: 1;
    stroke-dashoffset: 102;
  }
  100% {
    opacity: 1;
    stroke-dashoffset: 0;
  }
}

@keyframes soften-ink {
  0% {
    opacity: 0.92;
  }
  100% {
    opacity: 0.05;
  }
}

@keyframes wipe-reveal {
  0% {
    opacity: 0.2;
    clip-path: inset(0 100% 0 0);
  }
  20% {
    opacity: 1;
  }
  100% {
    opacity: 1;
    clip-path: inset(0 0% 0 0);
  }
}

@keyframes fade-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

@keyframes title-emerge {
  0% {
    opacity: 0;
    letter-spacing: 0.14em;
    transform: translateY(8px);
  }
  100% {
    opacity: 1;
    letter-spacing: 0.03em;
    transform: translateY(0);
  }
}
</style>
