<script setup lang="ts">
defineProps<{
  playing: boolean
  sketchMarkup: string
  roughMarkup: string
  detailUrl: string
}>()

const subtitleChars = '4FASS K09030523+350157'.split('')
const detailBands = [0, 1, 2, 3, 4]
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

    <!-- Layer 1: Stage 2 — Disjoint Cutout rough flat-color SVG (8.0s - 13.5s, 147 paths, zero full-screen wipe) -->
    <div class="layer-host rough-host" aria-hidden="true" v-html="roughMarkup" />

    <!-- Layer 2: Stage 3 — GPU-cached 61,523-path pure SVG revealed smoothly across 5 feathered depth bands (13.5s - 21.2s) -->
    <div v-if="detailUrl" class="layer-host detail-host" aria-hidden="true">
      <div
        v-for="b in detailBands"
        :key="`db-${b}`"
        class="detail-band"
        :class="`db-${b}`"
      >
        <img :src="detailUrl" alt="" class="detail-svg-img" decoding="sync" />
      </div>
    </div>

    <!-- Layer 3: Stage 1 — Native 2169x1220 fine black-ink sketch SVG (0.0s - 8.0s) -->
    <div class="layer-host sketch-host" aria-hidden="true" v-html="sketchMarkup" />

    <!-- Layer 4: Subtle upper-right sunlight sheen & Stage 4 Typography (no brush-sheen beams) -->
    <svg
      class="layer-svg finish-layer"
      viewBox="0 0 2169 1220"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="2027年 京都 延时摄影矢量绘制动画"
    >
      <defs>
        <radialGradient id="sun-bloom" cx="0.90" cy="0.06" r="0.38">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.3" />
          <stop offset="45%" stop-color="#fffbef" stop-opacity="0.11" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>

        <filter id="title-shadow" x="-10%" y="-20%" width="120%" height="150%">
          <feDropShadow dx="0" dy="3.5" stdDeviation="7" flood-color="#1c2c44" flood-opacity="0.46" />
        </filter>
      </defs>

      <!-- Subtle upper-right sky sun sheen (18.8s - 21.2s) -->
      <g class="atmosphere-layer" pointer-events="none">
        <rect
          x="0"
          y="0"
          width="2169"
          height="520"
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
  contain: strict;
}

.layer-svg,
.layer-host {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  contain: layout style paint;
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
  will-change: opacity;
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

.sketch-host :deep(.band-0 path) {
  stroke: #56667c;
  stroke-width: 1.05;
}
.sketch-host :deep(.band-1 path) {
  stroke: #3c5174;
  stroke-width: 1.15;
}

/* Stage 2: Disjoint Cutout rough waves (pure GPU clip-path + opacity, zero filter repaint) */
.rough-host :deep(.wave) {
  opacity: 0;
  clip-path: inset(0 100% 0 0);
  will-change: clip-path, opacity;
}

/* Stage 3: 5 GPU-composited feathered depth bands sharing the single pre-decoded 61,523-path detail.svg */
.detail-band {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  clip-path: inset(0 100% 0 0);
  will-change: clip-path, opacity;
  transform: translateZ(0);
}

.detail-svg-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

/* Soft vertical feathered masks per depth band so band transitions are seamless */
.db-0 {
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 22%, transparent 26%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 22%, transparent 26%);
}
.db-1 {
  -webkit-mask-image: linear-gradient(to bottom, transparent 20%, #000 24%, #000 41%, transparent 45%);
  mask-image: linear-gradient(to bottom, transparent 20%, #000 24%, #000 41%, transparent 45%);
}
.db-2 {
  -webkit-mask-image: linear-gradient(to bottom, transparent 39%, #000 43%, #000 69%, transparent 73%);
  mask-image: linear-gradient(to bottom, transparent 39%, #000 43%, #000 69%, transparent 73%);
}
.db-3 {
  -webkit-mask-image: linear-gradient(to bottom, transparent 67%, #000 71%, #000 81%, transparent 85%);
  mask-image: linear-gradient(to bottom, transparent 67%, #000 71%, #000 81%, transparent 85%);
}
.db-4 {
  -webkit-mask-image: linear-gradient(to bottom, transparent 79%, #000 83%, #000 100%);
  mask-image: linear-gradient(to bottom, transparent 79%, #000 83%, #000 100%);
}

.atmosphere-layer {
  opacity: 0;
  will-change: opacity;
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
/* ACTIVE TIMELINE (~24.2s total, locked 60fps GPU playback) */
/* Phase 1:  0.0s -  8.0s  Black-ink sketch (20 waves)       */
/* Phase 2:  8.0s - 13.5s  Cutout rough brush-wash sweeps    */
/* Phase 3: 13.5s - 21.2s  GPU-cached 61k-path detail sweeps */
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

/* ---------- Phase 2: Disjoint Cutout rough sweeps (8.0s - 13.5s) ---------- */
.is-playing .rough-host :deep(.w-0-0) { animation: band-sweep 0.8s cubic-bezier(0.22, 0.61, 0.36, 1) 8.0s forwards; }
.is-playing .rough-host :deep(.w-0-1) { animation: band-sweep 0.8s cubic-bezier(0.22, 0.61, 0.36, 1) 8.22s forwards; }
.is-playing .rough-host :deep(.w-0-2) { animation: band-sweep 0.8s cubic-bezier(0.22, 0.61, 0.36, 1) 8.44s forwards; }
.is-playing .rough-host :deep(.w-0-3) { animation: band-sweep 0.8s cubic-bezier(0.22, 0.61, 0.36, 1) 8.66s forwards; }

.is-playing .rough-host :deep(.w-1-0) { animation: band-sweep 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) 8.95s forwards; }
.is-playing .rough-host :deep(.w-1-1) { animation: band-sweep 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) 9.18s forwards; }
.is-playing .rough-host :deep(.w-1-2) { animation: band-sweep 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) 9.41s forwards; }
.is-playing .rough-host :deep(.w-1-3) { animation: band-sweep 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) 9.64s forwards; }

.is-playing .rough-host :deep(.w-2-0) { animation: band-sweep 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) 9.95s forwards; }
.is-playing .rough-host :deep(.w-2-1) { animation: band-sweep 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) 10.2s forwards; }
.is-playing .rough-host :deep(.w-2-2) { animation: band-sweep 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) 10.45s forwards; }
.is-playing .rough-host :deep(.w-2-3) { animation: band-sweep 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) 10.7s forwards; }

.is-playing .rough-host :deep(.w-3-0) { animation: band-sweep 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) 11.0s forwards; }
.is-playing .rough-host :deep(.w-3-1) { animation: band-sweep 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) 11.22s forwards; }
.is-playing .rough-host :deep(.w-3-2) { animation: band-sweep 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) 11.44s forwards; }
.is-playing .rough-host :deep(.w-3-3) { animation: band-sweep 0.85s cubic-bezier(0.22, 0.61, 0.36, 1) 11.66s forwards; }

.is-playing .rough-host :deep(.w-4-0) { animation: band-sweep 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) 11.95s forwards; }
.is-playing .rough-host :deep(.w-4-1) { animation: band-sweep 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) 12.18s forwards; }
.is-playing .rough-host :deep(.w-4-2) { animation: band-sweep 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) 12.41s forwards; }
.is-playing .rough-host :deep(.w-4-3) { animation: band-sweep 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) 12.64s forwards; }

/* ---------- Phase 3: GPU-composited 5-band detail sweeps (13.5s - 21.2s) ---------- */
.is-playing .db-0 { animation: band-sweep 1.65s cubic-bezier(0.25, 0.46, 0.45, 0.94) 13.5s forwards; }
.is-playing .db-1 { animation: band-sweep 1.75s cubic-bezier(0.25, 0.46, 0.45, 0.94) 14.85s forwards; }
.is-playing .db-2 { animation: band-sweep 1.95s cubic-bezier(0.25, 0.46, 0.45, 0.94) 16.25s forwards; }
.is-playing .db-3 { animation: band-sweep 1.75s cubic-bezier(0.25, 0.46, 0.45, 0.94) 17.85s forwards; }
.is-playing .db-4 { animation: band-sweep 1.85s cubic-bezier(0.25, 0.46, 0.45, 0.94) 19.2s forwards; }

.is-playing .atmosphere-layer {
  animation: fade-in 2.4s ease-out 18.8s forwards;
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
  100% { opacity: 0.08; }
}

@keyframes band-sweep {
  0% {
    opacity: 0.35;
    clip-path: inset(0 100% 0 0);
  }
  18% {
    opacity: 1;
  }
  100% {
    opacity: 1;
    clip-path: inset(0 0% 0 0);
  }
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
