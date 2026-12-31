<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  playing: boolean
  sketchMarkup: string
  roughImage: HTMLImageElement | null
  midImage: HTMLImageElement | null
  detailImage: HTMLImageElement | null
}>()

const subtitleChars = '4FASS K09030523+350157'.split('')
const paintCanvasRef = ref<HTMLCanvasElement | null>(null)

interface BrushDab {
  nx: number
  ny: number
  rx: number
  ry: number
  angle: number
  startTime: number
  duration: number
  done: boolean
}

// Deterministic PRNG for repeatable, artistic brush stroke placement
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Generate hundreds of fine, overlapping organic brush dabs progressing naturally
// from Sky -> Back Mountains -> Cityscape -> Mid Trees -> Foreground
function generateBrushDabs(
  stageStart: number,
  stageDuration: number,
  cols: number,
  rows: number,
  radiusScale: number,
  seed: number
): BrushDab[] {
  const rand = mulberry32(seed)
  const dabs: BrushDab[] = []
  const total = cols * rows

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Slight organic jitter in position & timing so it looks hand-painted, never a rigid grid
      const nx = (c + 0.5 + (rand() - 0.5) * 0.72) / cols
      const ny = (r + 0.5 + (rand() - 0.5) * 0.72) / rows

      // Progress flows gently top-to-bottom and left-to-right with organic wave variation
      const baseProgress = (r * cols + c) / total
      const jitter = (rand() - 0.5) * 0.045
      const p = Math.max(0, Math.min(0.95, baseProgress + jitter))

      const baseR = (1 / Math.min(cols, rows)) * radiusScale
      const rx = baseR * (0.95 + rand() * 0.45)
      const ry = baseR * (0.72 + rand() * 0.42)
      const angle = (rand() - 0.5) * 0.9

      dabs.push({
        nx: Math.max(0, Math.min(1, nx)),
        ny: Math.max(0, Math.min(1, ny)),
        rx,
        ry,
        angle,
        startTime: stageStart + p * (stageDuration - 0.55),
        duration: 0.45 + rand() * 0.25,
        done: false,
      })
    }
  }

  return dabs
}

// Draw image with exact "object-fit: cover" / preserveAspectRatio="xMidYMid slice" alignment
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number
) {
  const iw = img.naturalWidth || 2169
  const ih = img.naturalHeight || 1220
  const scale = Math.max(cw / iw, ch / ih)
  const dw = iw * scale
  const dh = ih * scale
  const dx = (cw - dw) * 0.5
  const dy = (ch - dh) * 0.5
  ctx.drawImage(img, dx, dy, dw, dh)
}

// Stamp a soft-feathered watercolor/gouache ellipse dab onto a mask canvas
function stampSoftDab(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dab: BrushDab,
  alpha: number
) {
  const cx = dab.nx * w
  const cy = dab.ny * h
  const rx = dab.rx * w
  const ry = dab.ry * h

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(dab.angle)
  ctx.scale(1, ry / Math.max(1, rx))

  const grad = ctx.createRadialGradient(0, 0, rx * 0.18, 0, 0, rx)
  grad.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(3)})`)
  grad.addColorStop(0.58, `rgba(255,255,255,${(alpha * 0.85).toFixed(3)})`)
  grad.addColorStop(1, 'rgba(255,255,255,0)')

  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(0, 0, rx, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

let rafId = 0
let roughBuf: HTMLCanvasElement | null = null
let midBuf: HTMLCanvasElement | null = null
let detailBuf: HTMLCanvasElement | null = null
let roughMask: HTMLCanvasElement | null = null
let midMask: HTMLCanvasElement | null = null
let detailMask: HTMLCanvasElement | null = null
let workLayer: HTMLCanvasElement | null = null
let animStartMs = 0
let paintingFinished = false

// 3-Round Progressive Coloring (total 17.5s, silky 60fps):
// Round 1 (Rough base wash):     8.0s -> 13.5s (5.5s, 18x10 = 180 soft brush dabs)
// Round 2 (Mid-detail shaping): 13.5s -> 19.5s (6.0s, 24x14 = 336 medium brush dabs)
// Round 3 (61k-path fine art):  19.5s -> 25.5s (6.0s, 30x16 = 480 ultra-fine brush dabs)
const R1_START = 8.0
const R1_END = 13.5
const R2_START = 13.5
const R2_END = 19.5
const R3_START = 19.5
const R3_END = 25.5

let roughDabs: BrushDab[] = []
let midDabs: BrushDab[] = []
let detailDabs: BrushDab[] = []

function initBuffers() {
  const display = paintCanvasRef.value
  if (!display || !props.roughImage || !props.midImage || !props.detailImage) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cw = Math.round(window.innerWidth * dpr)
  const ch = Math.round(window.innerHeight * dpr)

  display.width = cw
  display.height = ch

  roughBuf = document.createElement('canvas')
  roughBuf.width = cw
  roughBuf.height = ch
  drawImageCover(roughBuf.getContext('2d')!, props.roughImage, cw, ch)

  midBuf = document.createElement('canvas')
  midBuf.width = cw
  midBuf.height = ch
  drawImageCover(midBuf.getContext('2d')!, props.midImage, cw, ch)

  detailBuf = document.createElement('canvas')
  detailBuf.width = cw
  detailBuf.height = ch
  drawImageCover(detailBuf.getContext('2d')!, props.detailImage, cw, ch)

  // Half-resolution soft brush masks for feather-light GPU/CPU cost
  const mw = Math.max(320, Math.round(cw * 0.5))
  const mh = Math.max(180, Math.round(ch * 0.5))

  roughMask = document.createElement('canvas')
  roughMask.width = mw
  roughMask.height = mh

  midMask = document.createElement('canvas')
  midMask.width = mw
  midMask.height = mh

  detailMask = document.createElement('canvas')
  detailMask.width = mw
  detailMask.height = mh

  workLayer = document.createElement('canvas')
  workLayer.width = cw
  workLayer.height = ch

  if (paintingFinished) {
    const out = display.getContext('2d')!
    out.clearRect(0, 0, cw, ch)
    out.drawImage(detailBuf, 0, 0)
  }
}

function updateMaskDabs(
  maskCanvas: HTMLCanvasElement,
  dabs: BrushDab[],
  elapsed: number,
  endTime: number,
  nextStart: number
): boolean {
  const ctx = maskCanvas.getContext('2d')!
  const mw = maskCanvas.width
  const mh = maskCanvas.height
  let dirty = false

  if (elapsed <= endTime + 0.55) {
    for (let i = 0; i < dabs.length; i++) {
      const dab = dabs[i]
      if (dab.done || elapsed < dab.startTime) continue
      const p = Math.min(1, (elapsed - dab.startTime) / dab.duration)
      stampSoftDab(ctx, mw, mh, dab, 0.25 + p * 0.48)
      dirty = true
      if (p >= 1) {
        stampSoftDab(ctx, mw, mh, dab, 1.0)
        dab.done = true
      }
    }
  } else if (elapsed > endTime + 0.55 && elapsed < nextStart + 0.25) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, mw, mh)
    dirty = true
  }
  return dirty
}

function compositeLayer(
  out: CanvasRenderingContext2D,
  work: HTMLCanvasElement,
  mask: HTMLCanvasElement,
  src: HTMLCanvasElement,
  cw: number,
  ch: number
) {
  const wCtx = work.getContext('2d')!
  wCtx.globalCompositeOperation = 'source-over'
  wCtx.clearRect(0, 0, cw, ch)
  wCtx.drawImage(mask, 0, 0, cw, ch)
  wCtx.globalCompositeOperation = 'source-in'
  wCtx.drawImage(src, 0, 0)
  out.drawImage(work, 0, 0)
}

function renderFrame(now: number) {
  const display = paintCanvasRef.value
  if (
    !display ||
    !roughBuf ||
    !midBuf ||
    !detailBuf ||
    !roughMask ||
    !midMask ||
    !detailMask ||
    !workLayer
  ) {
    return
  }

  const elapsed = (now - animStartMs) / 1000
  const cw = display.width
  const ch = display.height

  if (elapsed < R1_START) {
    rafId = requestAnimationFrame(renderFrame)
    return
  }

  // Final lock-in at 25.95s: draw 100% crisp 61k-path detail SVG buffer and stop rAF loop
  if (elapsed >= R3_END + 0.45) {
    const out = display.getContext('2d')!
    out.clearRect(0, 0, cw, ch)
    out.drawImage(detailBuf, 0, 0)
    paintingFinished = true
    return
  }

  let dirty = false
  if (elapsed >= R1_START) {
    dirty = updateMaskDabs(roughMask, roughDabs, elapsed, R1_END, R2_START) || dirty
  }
  if (elapsed >= R2_START) {
    dirty = updateMaskDabs(midMask, midDabs, elapsed, R2_END, R3_START) || dirty
  }
  if (elapsed >= R3_START) {
    dirty = updateMaskDabs(detailMask, detailDabs, elapsed, R3_END, R3_END + 1) || dirty
  }

  if (dirty) {
    const out = display.getContext('2d')!
    out.clearRect(0, 0, cw, ch)
    compositeLayer(out, workLayer, roughMask, roughBuf, cw, ch)
    if (elapsed >= R2_START) {
      compositeLayer(out, workLayer, midMask, midBuf, cw, ch)
    }
    if (elapsed >= R3_START) {
      compositeLayer(out, workLayer, detailMask, detailBuf, cw, ch)
    }
  }

  rafId = requestAnimationFrame(renderFrame)
}

function startPaintingLoop() {
  cancelAnimationFrame(rafId)
  paintingFinished = false
  roughDabs = generateBrushDabs(R1_START, R1_END - R1_START, 18, 10, 1.2, 202701)
  midDabs = generateBrushDabs(R2_START, R2_END - R2_START, 24, 14, 1.15, 202702)
  detailDabs = generateBrushDabs(R3_START, R3_END - R3_START, 30, 16, 1.1, 202703)
  initBuffers()
  animStartMs = performance.now()
  rafId = requestAnimationFrame(renderFrame)
}

function handleResize() {
  initBuffers()
}

watch(
  () => [props.playing, props.roughImage, props.midImage, props.detailImage] as const,
  ([isPlaying, rImg, mImg, dImg]) => {
    if (isPlaying && rImg && mImg && dImg) {
      startPaintingLoop()
    }
  },
  { immediate: true }
)

onMounted(() => {
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', handleResize)
})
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

    <!-- Layer 1 & 2: Silky 60fps fine-grained brush canvas compositing pre-decoded rough.svg & 61k-path detail.svg -->
    <canvas ref="paintCanvasRef" class="layer-canvas" aria-hidden="true" />

    <!-- Layer 3: Stage 1 — Native 2169x1220 fine black-ink sketch SVG (0.0s - 8.0s) -->
    <div class="layer-host sketch-host" aria-hidden="true" v-html="sketchMarkup" />

    <!-- Layer 4: Subtle upper-right sunlight sheen -->
    <svg
      class="layer-svg finish-layer"
      viewBox="0 0 2169 1220"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="sun-bloom" cx="0.90" cy="0.06" r="0.38">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.3" />
          <stop offset="45%" stop-color="#fffbef" stop-opacity="0.11" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
      </defs>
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
    </svg>

    <!-- Layer 5: Stage 4 — 3D Flip Typography ("2027年 京都" + code -> backward flip -> "你好 世界") -->
    <div class="title-overlay" role="img" aria-label="2027年 京都 — 你好 世界">
      <div class="title-flip-stage">
        <div class="title-face title-front">2027年 京都</div>
        <div class="title-face title-back">你好 世界</div>
      </div>

      <div class="subtitle-row">
        <span
          v-for="(ch, idx) in subtitleChars"
          :key="`sub-${idx}`"
          class="sub-char"
          :style="{ '--cd': `${26.6 + idx * 0.068}s` }"
        >{{ ch === ' ' ? '\u00A0' : ch }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stage {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #faf9f5;
  contain: strict;
}

.layer-svg,
.layer-host,
.layer-canvas {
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

.atmosphere-layer {
  opacity: 0;
  will-change: opacity;
}

/* ---------- Stage 4: 3D Flip Typography Overlay ---------- */
.title-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 2.5vh;
  pointer-events: none;
  perspective: 1400px;
}

.title-flip-stage {
  position: relative;
  display: grid;
  place-items: center;
  transform-style: preserve-3d;
}

.title-face {
  grid-area: 1 / 1;
  font-family: 'Noto Sans JP', 'Hiragino Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: clamp(36px, min(7.6vw, 13.5vh), 156px);
  font-weight: 800;
  line-height: 1.08;
  color: #ffffff;
  letter-spacing: 0.03em;
  white-space: nowrap;
  text-shadow: 0 3px 14px rgba(28, 44, 68, 0.46);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transform-origin: center center;
  will-change: transform, opacity;
}

.title-front {
  opacity: 0;
}

.title-back {
  opacity: 0;
  transform: rotateX(-90deg);
}

.subtitle-row {
  margin-top: 0.9vh;
  font-family: 'Space Grotesk', 'Noto Sans JP', 'Segoe UI', sans-serif;
  font-size: clamp(13px, min(2.4vw, 4.25vh), 48px);
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.075em;
  white-space: nowrap;
  text-shadow: 0 2px 10px rgba(28, 44, 68, 0.46);
  transform-origin: center top;
  will-change: transform, opacity;
}

.sub-char {
  display: inline-block;
  opacity: 0;
}

/* ================================================================= */
/* ACTIVE TIMELINE (~32.0s total)                                    */
/* Phase 1:  0.0s -  8.0s  Black-ink sketch (20 waves)               */
/* Phase 2:  8.0s - 15.5s  Fine rough brush coloring (264 dabs)      */
/* Phase 3: 15.5s - 25.5s  Ultra-fine detail brush coloring (480)    */
/* Phase 4: 25.5s - 30.2s  "2027年 京都" & code appear + hold        */
/* Phase 5: 30.2s - 32.0s  Backward 3D flip -> "你好 世界"           */
/* ================================================================= */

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

/* Soften black ink gently during Stage 3 (17.5s -> 24.5s) */
.is-playing .sketch-host {
  animation: soften-ink 7.0s ease-in-out 17.5s forwards;
}

.is-playing .atmosphere-layer {
  animation: fade-in 3.0s ease-out 22.5s forwards;
}

/* ---------- Phase 4 & 5: Typography reveal + 3D backward flip to "你好 世界" (advanced 1s to 29.2s) ---------- */
.is-playing .title-front {
  animation:
    title-emerge 1.45s cubic-bezier(0.16, 1, 0.3, 1) 25.5s forwards,
    flip-back-out 0.85s cubic-bezier(0.55, 0.05, 0.68, 0.53) 29.2s forwards;
}

.is-playing .sub-char {
  animation: fade-in 0.38s ease-out var(--cd, 26.6s) forwards;
}

/* Subtitle vanishes smoothly alongside "2027年 京都" when flipping back at 29.2s */
.is-playing .subtitle-row {
  animation: subtitle-vanish 0.72s cubic-bezier(0.55, 0.05, 0.68, 0.53) 29.2s forwards;
}

/* "你好 世界" flips cleanly forward from the back right as "2027年 京都" clears 90deg */
.is-playing .title-back {
  animation: flip-front-in 0.95s cubic-bezier(0.22, 1, 0.36, 1) 29.92s forwards;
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

@keyframes fade-in {
  0% { opacity: 0; }
  100% { opacity: 1; }
}

@keyframes title-emerge {
  0% {
    opacity: 0;
    letter-spacing: 0.14em;
    transform: translateY(12px) rotateX(0deg);
  }
  100% {
    opacity: 1;
    letter-spacing: 0.03em;
    transform: translateY(0) rotateX(0deg);
  }
}

@keyframes flip-back-out {
  0% {
    opacity: 1;
    transform: rotateX(0deg) scale(1);
  }
  75% {
    opacity: 0.45;
  }
  100% {
    opacity: 0;
    transform: rotateX(90deg) scale(0.94);
  }
}

@keyframes subtitle-vanish {
  0% {
    opacity: 1;
    transform: translateY(0) rotateX(0deg);
  }
  100% {
    opacity: 0;
    transform: translateY(-8px) rotateX(55deg);
  }
}

@keyframes flip-front-in {
  0% {
    opacity: 0;
    transform: rotateX(-90deg) scale(0.94);
  }
  25% {
    opacity: 1;
  }
  100% {
    opacity: 1;
    transform: rotateX(0deg) scale(1);
  }
}
</style>
