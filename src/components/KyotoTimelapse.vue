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
    <!-- Layer 0: Warm anime drawing paper & drafting perspective guides (native 2169x1220) -->
    <svg
      class="layer-svg paper-layer"
      viewBox="0 0 2169 1220"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="paper-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#faf9f5" />
          <stop offset="100%" stop-color="#f2f0e8" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="2169" height="1220" fill="url(#paper-bg)" />
      <g class="guide-lines" stroke="#8a95a8" stroke-width="1" stroke-dasharray="8 8" fill="none">
        <line x1="0" y1="600" x2="2169" y2="600" />
        <line x1="1084.5" y1="0" x2="1084.5" y2="1220" />
        <line x1="1084.5" y1="600" x2="0" y2="1160" />
        <line x1="1084.5" y1="600" x2="2169" y2="1160" />
        <line x1="1084.5" y1="600" x2="0" y2="240" />
        <line x1="1084.5" y1="600" x2="2169" y2="240" />
      </g>
    </svg>

    <!-- Layer 1: Stage 2 — Disjoint Cutout rough flat-color SVG (8.0s - 13.5s, zero full-screen wipe) -->
    <div class="layer-host rough-host" aria-hidden="true" v-html="roughMarkup" />

    <!-- Layer 2: Stage 3 — Native 2169x1220 razor-sharp Polygon Cutout detail SVG (13.5s - 21.2s) -->
    <div class="layer-host detail-host" aria-hidden="true" v-html="detailMarkup" />

    <!-- Layer 3: Stage 1 — Native 2169x1220 fine black-ink sketch SVG (0.0s - 8.0s, softens 14.8s - 19.6s) -->
    <div class="layer-host sketch-host" aria-hidden="true" v-html="sketchMarkup" />

    <!-- Layer 4: Subtle sunlight bloom enhancer & Stage 4 Typography (native 2169x1220) -->
    <svg
      class="layer-svg finish-layer"
      viewBox="0 0 2169 1220"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="2027年 京都 延时摄影矢量绘制动画"
    >
      <defs>
        <!-- Gentle top-right sunlight sheen complementing the native 8-bit SVG sky -->
        <radialGradient id="sun-bloom" cx="0.88" cy="0.08" r="0.54">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.52" />
          <stop offset="32%" stop-color="#fffbef" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>

        <filter id="title-shadow" x="-10%" y="-20%" width="120%" height="150%">
          <feDropShadow dx="0" dy="3.5" stdDeviation="7" flood-color="#1c2c44" flood-opacity="0.46" />
        </filter>
      </defs>

      <!-- Subtle sunlight glow (18.6s - 21.2s) -->
      <g class="atmosphere-layer" pointer-events="none">
        <rect
          x="0"
          y="0"
          width="2169"
          height="1220"
          fill="url(#sun-bloom)"
          style="mix-blend-mode: screen"
        />
      </g>

      <!-- Stage 4: Typography matching exact original hello-world.jpg coordinates (21.2s - 24.2s) -->
      <g class="typography-layer" filter="url(#title-shadow)">
        <text
          x="1084.5"
          y="654"
          text-anchor="middle"
          class="title-main"
          xml:space="preserve"
        >2027年 京都</text>

        <text x="1084.5" y="761" text-anchor="middle" class="title-sub">
          <tspan
            v-for="(ch, idx) in subtitleChars"
            :key="`sub-${idx}`"
            class="sub-char"
            :style="{ '--cd': `${22.35 + idx * 0.068}s` }"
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

.sketch-host {
  opacity: 0.92;
}

.sketch-host :deep(path) {
  fill: none;
  stroke: #1c222c;
  stroke-width: 1.35;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 102;
  stroke-dashoffset: 102;
  opacity: 0;
}

/* Delicate lighter graphite lines for scattered upper clouds & faint back mountain contours */
.sketch-host :deep(.band-0 path) {
  stroke: #56667c;
  stroke-width: 1.05;
}
.sketch-host :deep(.band-1 path) {
  stroke: #344156;
  stroke-width: 1.2;
}

/* Disjoint Cutout rough waves & feathered detail mask tiles start hidden — zero full-screen wipes */
.rough-host :deep(.wave),
.detail-host :deep(.d-tile) {
  opacity: 0;
}

.atmosphere-layer {
  opacity: 0;
}

.title-main {
  font-family: 'Noto Sans JP', 'Hiragino Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 165px;
  font-weight: 800;
  fill: #ffffff;
  letter-spacing: 0.03em;
  opacity: 0;
}

.title-sub {
  font-family: 'Space Grotesk', 'Noto Sans JP', 'Segoe UI', sans-serif;
  font-size: 52px;
  font-weight: 700;
  fill: #ffffff;
  letter-spacing: 0.075em;
}

.sub-char {
  opacity: 0;
}

/* ========================================================= */
/* ACTIVE TIMELINE (~24.2s total)                            */
/* Phase 1:  0.0s -  8.0s  Black-ink sketch (20 waves)       */
/* Phase 2:  8.0s - 13.5s  Rough Cutout color blocking       */
/* Phase 3: 13.5s - 21.2s  Native 2169x1220 crisp detail SVG */
/* Phase 4: 21.2s - 24.2s  Typography reveal                 */
/* ========================================================= */

.is-playing .guide-lines {
  animation: guide-pulse 3.6s ease-out 0.05s forwards;
}

/* ---------- Phase 1: Black-ink sketch (5 depth bands x 4 left-to-right waves) ---------- */
.is-playing .sketch-host :deep(.w-0-0 path) { animation: draw-ink 1.2s ease-out 0.1s forwards; }
.is-playing .sketch-host :deep(.w-0-1 path) { animation: draw-ink 1.2s ease-out 0.4s forwards; }
.is-playing .sketch-host :deep(.w-0-2 path) { animation: draw-ink 1.2s ease-out 0.7s forwards; }
.is-playing .sketch-host :deep(.w-0-3 path) { animation: draw-ink 1.2s ease-out 1.0s forwards; }

.is-playing .sketch-host :deep(.w-1-0 path) { animation: draw-ink 1.3s ease-out 1.25s forwards; }
.is-playing .sketch-host :deep(.w-1-1 path) { animation: draw-ink 1.3s ease-out 1.6s forwards; }
.is-playing .sketch-host :deep(.w-1-2 path) { animation: draw-ink 1.3s ease-out 1.95s forwards; }
.is-playing .sketch-host :deep(.w-1-3 path) { animation: draw-ink 1.3s ease-out 2.3s forwards; }

.is-playing .sketch-host :deep(.w-2-0 path) { animation: draw-ink 1.6s ease-out 2.65s forwards; }
.is-playing .sketch-host :deep(.w-2-1 path) { animation: draw-ink 1.6s ease-out 3.1s forwards; }
.is-playing .sketch-host :deep(.w-2-2 path) { animation: draw-ink 1.6s ease-out 3.55s forwards; }
.is-playing .sketch-host :deep(.w-2-3 path) { animation: draw-ink 1.6s ease-out 4.0s forwards; }

.is-playing .sketch-host :deep(.w-3-0 path) { animation: draw-ink 1.4s ease-out 4.65s forwards; }
.is-playing .sketch-host :deep(.w-3-1 path) { animation: draw-ink 1.4s ease-out 5.05s forwards; }
.is-playing .sketch-host :deep(.w-3-2 path) { animation: draw-ink 1.4s ease-out 5.45s forwards; }
.is-playing .sketch-host :deep(.w-3-3 path) { animation: draw-ink 1.4s ease-out 5.85s forwards; }

.is-playing .sketch-host :deep(.w-4-0 path) { animation: draw-ink 1.45s ease-out 6.1s forwards; }
.is-playing .sketch-host :deep(.w-4-1 path) { animation: draw-ink 1.45s ease-out 6.45s forwards; }
.is-playing .sketch-host :deep(.w-4-2 path) { animation: draw-ink 1.45s ease-out 6.8s forwards; }
.is-playing .sketch-host :deep(.w-4-3 path) { animation: draw-ink 1.45s ease-out 7.15s forwards; }

.is-playing .sketch-host {
  animation: soften-ink 4.8s ease-in-out 14.8s forwards;
}

/* ---------- Phase 2: Disjoint rough flat-color blocking (8.0s - 13.5s) ---------- */
.is-playing .rough-host :deep(.w-0-0) { animation: fade-in 0.85s ease-out 8.0s forwards; }
.is-playing .rough-host :deep(.w-0-1) { animation: fade-in 0.85s ease-out 8.2s forwards; }
.is-playing .rough-host :deep(.w-0-2) { animation: fade-in 0.85s ease-out 8.4s forwards; }
.is-playing .rough-host :deep(.w-0-3) { animation: fade-in 0.85s ease-out 8.6s forwards; }

.is-playing .rough-host :deep(.w-1-0) { animation: fade-in 0.9s ease-out 8.95s forwards; }
.is-playing .rough-host :deep(.w-1-1) { animation: fade-in 0.9s ease-out 9.15s forwards; }
.is-playing .rough-host :deep(.w-1-2) { animation: fade-in 0.9s ease-out 9.35s forwards; }
.is-playing .rough-host :deep(.w-1-3) { animation: fade-in 0.9s ease-out 9.55s forwards; }

.is-playing .rough-host :deep(.w-2-0) { animation: fade-in 0.95s ease-out 9.9s forwards; }
.is-playing .rough-host :deep(.w-2-1) { animation: fade-in 0.95s ease-out 10.15s forwards; }
.is-playing .rough-host :deep(.w-2-2) { animation: fade-in 0.95s ease-out 10.4s forwards; }
.is-playing .rough-host :deep(.w-2-3) { animation: fade-in 0.95s ease-out 10.65s forwards; }

.is-playing .rough-host :deep(.w-3-0) { animation: fade-in 0.9s ease-out 11.0s forwards; }
.is-playing .rough-host :deep(.w-3-1) { animation: fade-in 0.9s ease-out 11.22s forwards; }
.is-playing .rough-host :deep(.w-3-2) { animation: fade-in 0.9s ease-out 11.44s forwards; }
.is-playing .rough-host :deep(.w-3-3) { animation: fade-in 0.9s ease-out 11.66s forwards; }

.is-playing .rough-host :deep(.w-4-0) { animation: fade-in 0.95s ease-out 11.95s forwards; }
.is-playing .rough-host :deep(.w-4-1) { animation: fade-in 0.95s ease-out 12.18s forwards; }
.is-playing .rough-host :deep(.w-4-2) { animation: fade-in 0.95s ease-out 12.41s forwards; }
.is-playing .rough-host :deep(.w-4-3) { animation: fade-in 0.95s ease-out 12.64s forwards; }

/* ---------- Phase 3: 52,555-path 2169x1220 Hierarchical.Stacked detail SVG via 20 feathered mask tiles (13.5s - 21.2s) ---------- */
.is-playing .detail-host :deep(.dt-0-0) { animation: fade-in 1.15s ease-out 13.5s forwards; }
.is-playing .detail-host :deep(.dt-0-1) { animation: fade-in 1.15s ease-out 13.8s forwards; }
.is-playing .detail-host :deep(.dt-0-2) { animation: fade-in 1.15s ease-out 14.1s forwards; }
.is-playing .detail-host :deep(.dt-0-3) { animation: fade-in 1.15s ease-out 14.4s forwards; }

.is-playing .detail-host :deep(.dt-1-0) { animation: fade-in 1.2s ease-out 14.8s forwards; }
.is-playing .detail-host :deep(.dt-1-1) { animation: fade-in 1.2s ease-out 15.1s forwards; }
.is-playing .detail-host :deep(.dt-1-2) { animation: fade-in 1.2s ease-out 15.4s forwards; }
.is-playing .detail-host :deep(.dt-1-3) { animation: fade-in 1.2s ease-out 15.7s forwards; }

.is-playing .detail-host :deep(.dt-2-0) { animation: fade-in 1.3s ease-out 16.1s forwards; }
.is-playing .detail-host :deep(.dt-2-1) { animation: fade-in 1.3s ease-out 16.45s forwards; }
.is-playing .detail-host :deep(.dt-2-2) { animation: fade-in 1.3s ease-out 16.8s forwards; }
.is-playing .detail-host :deep(.dt-2-3) { animation: fade-in 1.3s ease-out 17.15s forwards; }

.is-playing .detail-host :deep(.dt-3-0) { animation: fade-in 1.2s ease-out 17.65s forwards; }
.is-playing .detail-host :deep(.dt-3-1) { animation: fade-in 1.2s ease-out 17.95s forwards; }
.is-playing .detail-host :deep(.dt-3-2) { animation: fade-in 1.2s ease-out 18.25s forwards; }
.is-playing .detail-host :deep(.dt-3-3) { animation: fade-in 1.2s ease-out 18.55s forwards; }

.is-playing .detail-host :deep(.dt-4-0) { animation: fade-in 1.25s ease-out 18.95s forwards; }
.is-playing .detail-host :deep(.dt-4-1) { animation: fade-in 1.25s ease-out 19.28s forwards; }
.is-playing .detail-host :deep(.dt-4-2) { animation: fade-in 1.25s ease-out 19.61s forwards; }
.is-playing .detail-host :deep(.dt-4-3) { animation: fade-in 1.25s ease-out 19.94s forwards; }

.is-playing .atmosphere-layer {
  animation: fade-in 2.6s ease-out 18.6s forwards;
}

/* ---------- Phase 4: Typography reveal (21.2s - 24.2s) ---------- */
.is-playing .title-main {
  animation: title-emerge 1.45s cubic-bezier(0.16, 1, 0.3, 1) 21.2s forwards;
}

.is-playing .sub-char {
  animation: fade-in 0.38s ease-out var(--cd, 22.4s) forwards;
}

/* ---------- Keyframes ---------- */
@keyframes guide-pulse {
  0% { opacity: 0; }
  18% { opacity: 0.38; }
  70% { opacity: 0.2; }
  100% { opacity: 0; }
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
  0% { opacity: 0.92; }
  100% { opacity: 0.03; }
}

@keyframes fade-in {
  0% { opacity: 0; }
  100% { opacity: 1; }
}

@keyframes title-emerge {
  0% {
    opacity: 0;
    letter-spacing: 0.14em;
    transform: translateY(14px);
  }
  100% {
    opacity: 1;
    letter-spacing: 0.03em;
    transform: translateY(0);
  }
}
</style>
