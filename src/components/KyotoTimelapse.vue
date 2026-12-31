<script setup lang="ts">
import {
  CLOUDS,
  FAR_CITY,
  FOREGROUND_HOUSES,
  FOREGROUND_TREES,
  LOWER_CITY_ROOFS,
  MID_CITY,
  MID_TREE_BELT,
  MOUNTAINS,
  SKY_BIRDS,
} from '../data/kyotoScene'

defineProps<{
  playing: boolean
}>()

const subtitleChars = '4FASS K09030523+350157'.split('')
</script>

<template>
  <div class="stage" :class="{ 'is-playing': playing }">
    <svg
      class="scene-svg"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="2027年 京都 延时摄影矢量绘制动画"
    >
      <defs>
        <!-- Warm anime paper base -->
        <linearGradient id="paper-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#faf9f5" />
          <stop offset="100%" stop-color="#f2f0e8" />
        </linearGradient>

        <!-- Stage 2: Flat rough sky wash -->
        <linearGradient id="sky-rough" x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0%" stop-color="#a8d3f2" />
          <stop offset="55%" stop-color="#d2e8f8" />
          <stop offset="100%" stop-color="#f7f6ee" />
        </linearGradient>

        <!-- Stage 3: Detailed radiant anime sky -->
        <linearGradient id="sky-detail" x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0%" stop-color="#7bc0ee" />
          <stop offset="28%" stop-color="#a5d5f6" />
          <stop offset="58%" stop-color="#d8ecf9" />
          <stop offset="82%" stop-color="#f5f8f5" />
          <stop offset="100%" stop-color="#fffef5" />
        </linearGradient>

        <!-- Top-right afternoon sun glow -->
        <radialGradient id="sun-bloom" cx="0.86" cy="0.09" r="0.58">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="26%" stop-color="#fff9e2" stop-opacity="0.65" />
          <stop offset="58%" stop-color="#f8f4e4" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>

        <!-- Mountain gradients -->
        <linearGradient id="mt-far-detail" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#9cb7de" />
          <stop offset="55%" stop-color="#b5c9e7" />
          <stop offset="100%" stop-color="#d6e0f0" />
        </linearGradient>

        <linearGradient id="mt-main-detail" x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stop-color="#6987c2" />
          <stop offset="45%" stop-color="#7d9bcf" />
          <stop offset="80%" stop-color="#9db5de" />
          <stop offset="100%" stop-color="#c3d2ea" />
        </linearGradient>

        <linearGradient id="mt-foothill-detail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#87a2d2" stop-opacity="0.72" />
          <stop offset="100%" stop-color="#c6d5eb" stop-opacity="0.9" />
        </linearGradient>

        <linearGradient id="city-backdrop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c3d1e4" />
          <stop offset="55%" stop-color="#8b9ab2" />
          <stop offset="100%" stop-color="#586475" />
        </linearGradient>

        <linearGradient id="ground-backdrop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#314e29" />
          <stop offset="35%" stop-color="#48574a" />
          <stop offset="100%" stop-color="#3a4346" />
        </linearGradient>

        <!-- Atmospheric city haze -->
        <linearGradient id="city-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#dae5f5" stop-opacity="0.65" />
          <stop offset="45%" stop-color="#e4ecf8" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#e4ecf8" stop-opacity="0" />
        </linearGradient>

        <!-- Cloud sunlit gradient -->
        <linearGradient id="cloud-lit" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="72%" stop-color="#f4f9fe" />
          <stop offset="100%" stop-color="#d8e9f8" />
        </linearGradient>

        <!-- Kyoto Tower gradients -->
        <linearGradient id="tower-shaft" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#b8c4d6" />
          <stop offset="45%" stop-color="#eef3fa" />
          <stop offset="100%" stop-color="#ffffff" />
        </linearGradient>

        <!-- Center apartment gradient -->
        <linearGradient id="apt-wall" x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stop-color="#4e433a" />
          <stop offset="55%" stop-color="#65584e" />
          <stop offset="100%" stop-color="#7c6e62" />
        </linearGradient>

        <!-- Subtle anime softness & glow filters -->
        <filter id="soft-cloud" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>

        <filter id="sun-haze-blur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="14" />
        </filter>

        <filter id="title-shadow" x="-10%" y="-20%" width="120%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="6" flood-color="#1e2d45" flood-opacity="0.52" />
        </filter>

        <!-- Animated brush sweep clip for rough sky wash -->
        <clipPath id="sky-wash-clip">
          <rect class="wash-clip-rect" x="0" y="0" width="1600" height="440" />
        </clipPath>
      </defs>

      <!-- ========================================================= -->
      <!-- LAYER 0: DRAWING PAPER BASE                               -->
      <!-- ========================================================= -->
      <rect x="0" y="0" width="1600" height="900" fill="url(#paper-bg)" />

      <!-- Subtle artist perspective guide lines (visible only during early sketch) -->
      <g class="guide-lines" stroke="#8a95a8" stroke-width="0.7" stroke-dasharray="6 6" fill="none">
        <line x1="0" y1="442" x2="1600" y2="442" />
        <line x1="800" y1="0" x2="800" y2="900" />
        <line x1="800" y1="442" x2="0" y2="860" />
        <line x1="800" y1="442" x2="1600" y2="860" />
        <line x1="800" y1="442" x2="0" y2="180" />
        <line x1="800" y1="442" x2="1600" y2="180" />
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 1: SKY & CLOUDS                                     -->
      <!-- ========================================================= -->
      <!-- Stage 2: Rough flat sky wash -->
      <g class="rough-layer" style="--rough-delay: 6.0s">
        <rect
          x="0"
          y="0"
          width="1600"
          height="430"
          fill="url(#sky-rough)"
          clip-path="url(#sky-wash-clip)"
        />
        <path
          v-for="c in CLOUDS"
          :key="`rough-${c.id}`"
          :d="c.outlinePath"
          fill="#f9fcff"
          class="rough-item"
          :style="{ '--d': `${c.roughDelay}s` }"
        />
      </g>

      <!-- Stage 3: Detailed radiant sky & soft shaded clouds -->
      <g class="detail-layer" style="--detail-delay: 10.1s">
        <rect x="0" y="0" width="1600" height="430" fill="url(#sky-detail)" />
        <g v-for="c in CLOUDS" :key="`detail-${c.id}`" class="detail-item" :style="{ '--d': `${c.detailDelay}s` }">
          <path :d="c.outlinePath" fill="url(#cloud-lit)" filter="url(#soft-cloud)" opacity="0.92" />
          <path :d="c.shadowPath" fill="#c7dff4" opacity="0.52" filter="url(#soft-cloud)" />
        </g>
        <!-- Tiny distant flying silhouettes -->
        <g class="detail-item" style="--d: 13.6s" fill="#8b96a6" opacity="0.65">
          <path v-for="b in SKY_BIRDS" :key="b.id" :d="b.d" />
        </g>
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 2: DISTANT MOUNTAINS                                -->
      <!-- ========================================================= -->
      <!-- Stage 2: Rough flat mountain silhouettes -->
      <g class="rough-layer">
        <path :d="MOUNTAINS.farRidge" fill="#bccce3" class="rough-item" style="--d: 6.55s" />
        <path :d="MOUNTAINS.mainRidge" fill="#89a3cf" class="rough-item" style="--d: 6.85s" />
      </g>

      <!-- Stage 3: Detailed atmospheric layered mountains -->
      <g class="detail-layer">
        <path :d="MOUNTAINS.farRidge" fill="url(#mt-far-detail)" class="detail-item" style="--d: 10.6s" />
        <!-- Subtle ridge spires -->
        <g class="detail-item" style="--d: 11.1s" stroke="#a6bad9" stroke-width="2" stroke-linecap="round">
          <line
            v-for="sp in MOUNTAINS.spires"
            :key="`det-${sp.id}`"
            :x1="sp.x"
            :y1="sp.yTop"
            :x2="sp.x"
            :y2="sp.yBot"
          />
        </g>
        <path :d="MOUNTAINS.mainRidge" fill="url(#mt-main-detail)" class="detail-item" style="--d: 10.95s" />
        <path :d="MOUNTAINS.foothillRidge" fill="url(#mt-foothill-detail)" class="detail-item" style="--d: 11.3s" />
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 3: CITYSCAPE (城市 - 远景 + 京都塔 + 中景建筑)       -->
      <!-- ========================================================= -->
      <!-- City & foreground ground backdrops (prevents paper gaps between buildings/trees) -->
      <g class="rough-layer">
        <rect x="0" y="440" width="1600" height="250" fill="#a8b7cc" class="rough-item" style="--d: 7.05s" />
        <rect x="0" y="670" width="1600" height="230" fill="#526945" class="rough-item" style="--d: 8.15s" />
      </g>

      <g class="detail-layer">
        <rect x="0" y="440" width="1600" height="250" fill="url(#city-backdrop)" class="detail-item" style="--d: 11.4s" />
        <rect x="0" y="670" width="1600" height="230" fill="url(#ground-backdrop)" class="detail-item" style="--d: 12.4s" />
      </g>

      <!-- 3A: Far city band -->
      <g class="rough-layer">
        <rect
          v-for="b in FAR_CITY"
          :key="`rf-${b.id}`"
          :x="b.x"
          :y="b.y"
          :width="b.w"
          :height="b.h"
          :fill="b.roughColor"
          class="rough-item"
          :style="{ '--d': `${b.roughDelay}s` }"
        />
      </g>

      <g class="detail-layer">
        <g
          v-for="b in FAR_CITY"
          :key="`df-${b.id}`"
          class="detail-item"
          :style="{ '--d': `${b.detailDelay}s` }"
        >
          <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" :fill="b.litColor" />
          <rect :x="b.x" :y="b.y" :width="b.sideW" :height="b.h" :fill="b.shadeColor" opacity="0.65" />
          <rect :x="b.x" :y="b.y" :width="b.w" :height="2" :fill="b.roofColor" opacity="0.8" />
        </g>
        <!-- Soft mist over far city -->
        <rect x="0" y="370" width="1600" height="125" fill="url(#city-haze)" class="detail-item" style="--d: 12.1s" />
      </g>

      <!-- 3B: Kyoto Tower (京都塔, x ≈ 1182) -->
      <g class="rough-layer">
        <g class="rough-item" style="--d: 7.45s">
          <rect x="1162" y="405" width="40" height="68" fill="#b7c3d6" />
          <polygon points="1174,386 1190,386 1194,405 1170,405" fill="#d98778" />
          <polygon points="1177,348 1187,348 1189,386 1175,386" fill="#e6ecf5" />
          <rect x="1173" y="340" width="18" height="10" rx="2" fill="#e6ecf5" />
          <line x1="1182" y1="312" x2="1182" y2="340" stroke="#d5dfed" stroke-width="2.2" />
        </g>
      </g>

      <g class="detail-layer">
        <g class="detail-item" style="--d: 12.2s">
          <!-- Tower base building -->
          <rect x="1162" y="405" width="40" height="68" fill="#cfd9e8" />
          <rect x="1162" y="405" width="13" height="68" fill="#7d8da8" />
          <!-- Iconic red-orange tapered collar -->
          <polygon points="1174,386 1190,386 1194,405 1170,405" fill="#d16756" />
          <polygon points="1174,386 1180,386 1178,405 1170,405" fill="#a8493b" />
          <!-- White tapered shaft -->
          <polygon points="1177,348 1187,348 1189,386 1175,386" fill="url(#tower-shaft)" />
          <!-- Observation deck -->
          <rect x="1172.5" y="339" width="19" height="11" rx="2.5" fill="#f7faff" />
          <rect x="1173.5" y="343" width="17" height="3" fill="#637896" />
          <!-- Spire needle -->
          <line x1="1182" y1="312" x2="1182" y2="339" stroke="#f2f6fc" stroke-width="2.4" />
          <circle cx="1182" cy="312" r="1.8" fill="#ffffff" />
        </g>
      </g>

      <!-- 3C: Midground dense Kyoto city buildings -->
      <g class="rough-layer">
        <g
          v-for="b in MID_CITY"
          :key="`rm-${b.id}`"
          class="rough-item"
          :style="{ '--d': `${b.roughDelay}s` }"
        >
          <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" :fill="b.roughColor" />
          <rect
            v-if="b.roofType === 'penthouse'"
            :x="b.x + b.w * 0.25"
            :y="b.y - 8"
            :width="b.w * 0.45"
            height="8"
            :fill="b.roughColor"
          />
          <polygon
            v-else-if="b.roofType === 'gable'"
            :points="`${b.x},${b.y} ${b.x + b.w / 2},${b.y - 10} ${b.x + b.w},${b.y}`"
            :fill="b.roughColor"
          />
        </g>
      </g>

      <g class="detail-layer">
        <g
          v-for="b in MID_CITY"
          :key="`dm-${b.id}`"
          class="detail-item"
          :style="{ '--d': `${b.detailDelay}s` }"
        >
          <!-- Main sunlit facade -->
          <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" :fill="b.litColor" />
          <!-- Cool left shadow side -->
          <rect :x="b.x" :y="b.y" :width="b.sideW" :height="b.h" :fill="b.shadeColor" />
          <!-- Bright sunlit top rim -->
          <rect :x="b.x" :y="b.y" :width="b.w" :height="2.4" :fill="b.roofColor" />
          <!-- Roof accessories -->
          <g v-if="b.roofType === 'penthouse'">
            <rect :x="b.x + b.w * 0.25" :y="b.y - 8" :width="b.w * 0.45" height="8" :fill="b.litColor" />
            <rect :x="b.x + b.w * 0.25" :y="b.y - 8" :width="b.w * 0.14" height="8" :fill="b.shadeColor" />
          </g>
          <g v-else-if="b.roofType === 'tank'">
            <rect :x="b.x + b.w * 0.62" :y="b.y - 7" width="7" height="7" rx="1" :fill="b.roofColor" />
          </g>
          <polygon
            v-else-if="b.roofType === 'gable'"
            :points="`${b.x},${b.y} ${b.x + b.w / 2},${b.y - 10} ${b.x + b.w},${b.y}`"
            :fill="b.shadeColor"
          />
          <line
            v-else-if="b.roofType === 'spire'"
            :x1="b.x + b.w * 0.55"
            :y1="b.y - 16"
            :x2="b.x + b.w * 0.55"
            :y2="b.y"
            stroke="#8a9bb5"
            stroke-width="1.3"
          />
          <!-- Architectural window bands -->
          <g :fill="b.shadeColor" opacity="0.45">
            <rect
              v-for="r in Math.min(b.windowRows, 6)"
              :key="`w-${b.id}-${r}`"
              :x="b.x + b.sideW + 3"
              :y="b.y + 6 + (r - 1) * 10"
              :width="Math.max(4, b.w - b.sideW - 6)"
              height="4"
              rx="0.5"
            />
          </g>
        </g>
      </g>

      <!-- 3D: Lower-midground residential roofs right behind tree belt -->
      <g class="rough-layer">
        <g
          v-for="h in LOWER_CITY_ROOFS"
          :key="`rl-${h.id}`"
          class="rough-item"
          :style="{ '--d': `${h.roughDelay}s` }"
        >
          <rect :x="h.x" :y="h.y + h.roofH" :width="h.w" :height="h.h" :fill="h.roughColor" />
          <polygon
            :points="`${h.x - 3},${h.y + h.roofH} ${h.x + h.w * 0.2},${h.y} ${h.x + h.w * 0.8},${h.y} ${h.x + h.w + 3},${h.y + h.roofH}`"
            :fill="h.roofColor"
          />
        </g>
      </g>

      <g class="detail-layer">
        <g
          v-for="h in LOWER_CITY_ROOFS"
          :key="`dl-${h.id}`"
          class="detail-item"
          :style="{ '--d': `${h.detailDelay}s` }"
        >
          <rect :x="h.x" :y="h.y + h.roofH" :width="h.w" :height="h.h" :fill="h.wallColor" />
          <rect :x="h.x" :y="h.y + h.roofH" :width="h.w * 0.35" :height="h.h" fill="#6f7a88" opacity="0.55" />
          <polygon
            :points="`${h.x - 3},${h.y + h.roofH} ${h.x + h.w * 0.2},${h.y} ${h.x + h.w * 0.8},${h.y} ${h.x + h.w + 3},${h.y + h.roofH}`"
            :fill="h.roofColor"
          />
          <line
            :x1="h.x + h.w * 0.2"
            :y1="h.y + 1"
            :x2="h.x + h.w * 0.8"
            :y2="h.y + 1"
            :stroke="h.roofLitColor"
            stroke-width="2"
          />
        </g>
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 4: MID-FOREGROUND TREE BELT (周围树木 - 中景树带)    -->
      <!-- ========================================================= -->
      <g class="rough-layer">
        <path
          v-for="t in MID_TREE_BELT"
          :key="`rmt-${t.id}`"
          :d="t.path"
          :fill="t.roughColor"
          class="rough-item"
          :style="{ '--d': `${t.roughDelay}s` }"
        />
      </g>

      <g class="detail-layer">
        <g
          v-for="t in MID_TREE_BELT"
          :key="`dmt-${t.id}`"
          class="detail-item"
          :style="{ '--d': `${t.detailDelay}s` }"
        >
          <path :d="t.path" :fill="t.baseColor" />
          <path :d="t.shadowPath" :fill="t.shadowColor" opacity="0.62" />
          <ellipse
            v-for="(hb, hi) in t.highlightBlobs"
            :key="`hb-${t.id}-${hi}`"
            :cx="hb.cx"
            :cy="hb.cy"
            :rx="hb.rx"
            :ry="hb.ry"
            :fill="hb.color"
            :opacity="hb.opacity"
          />
        </g>

        <!-- Small white telecom tower rising out of right-side tree belt -->
        <g class="detail-item" style="--d: 13.1s">
          <line x1="1166" y1="670" x2="1166" y2="752" stroke="#dce5ee" stroke-width="3.2" />
          <rect x="1158" y="684" width="16" height="5" fill="#e9f0f7" />
          <rect x="1160" y="698" width="12" height="4" fill="#cdd8e3" />
          <circle cx="1166" cy="670" r="2.2" fill="#ffffff" />
        </g>
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 5: FOREGROUND NEIGHBORHOOD (城市 - 前景屋顶与公寓)   -->
      <!-- ========================================================= -->
      <!-- 5A: Traditional Japanese houses -->
      <g class="rough-layer">
        <g
          v-for="h in FOREGROUND_HOUSES"
          :key="`rfh-${h.id}`"
          class="rough-item"
          :style="{ '--d': `${h.roughDelay}s` }"
        >
          <rect :x="h.x" :y="h.y + h.roofH" :width="h.w" :height="h.h + 40" :fill="h.roughColor" />
          <polygon
            :points="`${h.x - 4},${h.y + h.roofH} ${h.x + h.w * 0.22},${h.y} ${h.x + h.w * 0.78},${h.y} ${h.x + h.w + 4},${h.y + h.roofH}`"
            :fill="h.roofColor"
          />
        </g>
      </g>

      <g class="detail-layer">
        <g
          v-for="h in FOREGROUND_HOUSES"
          :key="`dfh-${h.id}`"
          class="detail-item"
          :style="{ '--d': `${h.detailDelay}s` }"
        >
          <rect :x="h.x" :y="h.y + h.roofH" :width="h.w" :height="h.h + 40" :fill="h.wallColor" />
          <rect :x="h.x" :y="h.y + h.roofH" :width="h.w * 0.36" :height="h.h + 40" fill="#4f585e" opacity="0.45" />
          <!-- Sloped kawara tile roof -->
          <polygon
            :points="`${h.x - 4},${h.y + h.roofH} ${h.x + h.w * 0.22},${h.y} ${h.x + h.w * 0.78},${h.y} ${h.x + h.w + 4},${h.y + h.roofH}`"
            :fill="h.roofColor"
          />
          <!-- Sunlit ridge line -->
          <line
            :x1="h.x + h.w * 0.22"
            :y1="h.y + 1.5"
            :x2="h.x + h.w * 0.78"
            :y2="h.y + 1.5"
            :stroke="h.roofLitColor"
            stroke-width="2.6"
          />
          <!-- Small window -->
          <rect
            :x="h.x + h.w * 0.52"
            :y="h.y + h.roofH + 8"
            :width="Math.max(8, h.w * 0.22)"
            height="10"
            fill="#323b42"
            opacity="0.72"
          />
        </g>
      </g>

      <!-- 5B: Center-bottom prominent brown apartment building -->
      <g class="rough-layer">
        <g class="rough-item" style="--d: 9.05s">
          <rect x="720" y="746" width="236" height="132" fill="#6b5d52" />
          <rect x="716" y="740" width="244" height="8" fill="#8b7d70" />
        </g>
      </g>

      <g class="detail-layer">
        <g class="detail-item" style="--d: 13.2s">
          <rect x="720" y="746" width="236" height="132" fill="url(#apt-wall)" />
          <!-- Left shaded wing -->
          <rect x="720" y="746" width="38" height="132" fill="#3f362f" />
          <!-- Sunlit roof parapet -->
          <rect x="716" y="740" width="244" height="8" fill="#b7a899" />
          <rect x="716" y="746" width="244" height="3" fill="#473d36" />
          <!-- 4 horizontal balcony floors -->
          <g v-for="fl in 4" :key="`apt-fl-${fl}`">
            <rect :x="764" :y="756 + (fl - 1) * 26" width="184" height="12" fill="#2f2823" opacity="0.82" />
            <rect :x="762" :y="768 + (fl - 1) * 26" width="188" height="5" fill="#9a8c7e" />
            <!-- Balcony dividers -->
            <rect
              v-for="col in 5"
              :key="`apt-div-${fl}-${col}`"
              :x="764 + col * 32"
              :y="756 + (fl - 1) * 26"
              width="3"
              height="12"
              fill="#7c6e62"
            />
          </g>
        </g>
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 6: FOREGROUND SUNLIT TREES (周围树木 - 前景树冠)     -->
      <!-- ========================================================= -->
      <g class="rough-layer">
        <path
          v-for="t in FOREGROUND_TREES"
          :key="`rft-${t.id}`"
          :d="t.path"
          :fill="t.roughColor"
          class="rough-item"
          :style="{ '--d': `${t.roughDelay}s` }"
        />
      </g>

      <g class="detail-layer">
        <g
          v-for="t in FOREGROUND_TREES"
          :key="`dft-${t.id}`"
          class="detail-item"
          :style="{ '--d': `${t.detailDelay}s` }"
        >
          <path :d="t.path" :fill="t.baseColor" />
          <path :d="t.shadowPath" :fill="t.shadowColor" opacity="0.58" />
          <ellipse
            v-for="(hb, hi) in t.highlightBlobs"
            :key="`fhb-${t.id}-${hi}`"
            :cx="hb.cx"
            :cy="hb.cy"
            :rx="hb.rx"
            :ry="hb.ry"
            :fill="hb.color"
            :opacity="hb.opacity"
          />
        </g>
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 7: BLACK INK SKETCH LINE-ART (黑线白描层)            -->
      <!-- Draws in 0s-6s, stays sharp in 6s-10s, softens in 10s-14s -->
      <!-- ========================================================= -->
      <g class="sketch-master" fill="none" stroke="#1e242e" stroke-linecap="round" stroke-linejoin="round">
        <!-- Clouds outline -->
        <path
          v-for="c in CLOUDS"
          :key="`sk-${c.id}`"
          :d="c.outlinePath"
          pathLength="100"
          stroke-width="1.4"
          class="sketch-path"
          :style="{ '--d': `${c.sketchDelay}s`, '--dur': '1.0s' }"
        />

        <!-- Mountain contours & spires -->
        <path
          :d="MOUNTAINS.farRidgeLine"
          pathLength="100"
          stroke-width="1.4"
          class="sketch-path"
          style="--d: 0.45s; --dur: 1.2s"
        />
        <path
          :d="MOUNTAINS.mainRidgeLine"
          pathLength="100"
          stroke-width="1.9"
          class="sketch-path"
          style="--d: 0.75s; --dur: 1.3s"
        />
        <line
          v-for="sp in MOUNTAINS.spires"
          :key="`sk-${sp.id}`"
          :x1="sp.x"
          :y1="sp.yTop"
          :x2="sp.x"
          :y2="sp.yBot"
          pathLength="100"
          stroke-width="1.3"
          class="sketch-path"
          style="--d: 1.15s; --dur: 0.4s"
        />

        <!-- Far city skyline -->
        <rect
          v-for="b in FAR_CITY"
          :key="`sk-${b.id}`"
          :x="b.x"
          :y="b.y"
          :width="b.w"
          :height="b.h"
          pathLength="100"
          stroke-width="0.95"
          class="sketch-path"
          :style="{ '--d': `${b.sketchDelay}s`, '--dur': '0.55s' }"
        />

        <!-- Kyoto Tower line-art -->
        <g stroke-width="1.5">
          <rect
            x="1162"
            y="405"
            width="40"
            height="68"
            pathLength="100"
            class="sketch-path"
            style="--d: 1.95s; --dur: 0.6s"
          />
          <polygon
            points="1174,386 1190,386 1194,405 1170,405"
            pathLength="100"
            class="sketch-path"
            style="--d: 2.1s; --dur: 0.5s"
          />
          <polygon
            points="1177,348 1187,348 1189,386 1175,386"
            pathLength="100"
            class="sketch-path"
            style="--d: 2.2s; --dur: 0.5s"
          />
          <rect
            x="1172.5"
            y="339"
            width="19"
            height="11"
            rx="2.5"
            pathLength="100"
            class="sketch-path"
            style="--d: 2.3s; --dur: 0.4s"
          />
          <line
            x1="1182"
            y1="312"
            x2="1182"
            y2="339"
            pathLength="100"
            class="sketch-path"
            style="--d: 2.4s; --dur: 0.35s"
          />
        </g>

        <!-- Midground city line-art -->
        <g stroke-width="1.25">
          <rect
            v-for="b in MID_CITY"
            :key="`sk-${b.id}`"
            :x="b.x"
            :y="b.y"
            :width="b.w"
            :height="b.h"
            pathLength="100"
            class="sketch-path"
            :style="{ '--d': `${b.sketchDelay}s`, '--dur': '0.65s' }"
          />
        </g>

        <!-- Lower residential roofs line-art -->
        <g stroke-width="1.15">
          <polygon
            v-for="h in LOWER_CITY_ROOFS"
            :key="`sk-${h.id}`"
            :points="`${h.x - 3},${h.y + h.roofH} ${h.x + h.w * 0.2},${h.y} ${h.x + h.w * 0.8},${h.y} ${h.x + h.w + 3},${h.y + h.roofH}`"
            pathLength="100"
            class="sketch-path"
            :style="{ '--d': `${h.sketchDelay}s`, '--dur': '0.55s' }"
          />
        </g>

        <!-- Mid-foreground tree belt line-art -->
        <g stroke-width="1.45">
          <path
            v-for="t in MID_TREE_BELT"
            :key="`sk-${t.id}`"
            :d="t.path"
            pathLength="100"
            class="sketch-path"
            :style="{ '--d': `${t.sketchDelay}s`, '--dur': '0.7s' }"
          />
          <line
            x1="1166"
            y1="670"
            x2="1166"
            y2="752"
            pathLength="100"
            stroke-width="1.6"
            class="sketch-path"
            style="--d: 4.15s; --dur: 0.4s"
          />
        </g>

        <!-- Foreground houses line-art -->
        <g stroke-width="1.35">
          <g v-for="h in FOREGROUND_HOUSES" :key="`sk-${h.id}`">
            <rect
              :x="h.x"
              :y="h.y + h.roofH"
              :width="h.w"
              :height="h.h"
              pathLength="100"
              class="sketch-path"
              :style="{ '--d': `${h.sketchDelay}s`, '--dur': '0.55s' }"
            />
            <polygon
              :points="`${h.x - 4},${h.y + h.roofH} ${h.x + h.w * 0.22},${h.y} ${h.x + h.w * 0.78},${h.y} ${h.x + h.w + 4},${h.y + h.roofH}`"
              pathLength="100"
              class="sketch-path"
              :style="{ '--d': `${h.sketchDelay + 0.1}s`, '--dur': '0.55s' }"
            />
          </g>
        </g>

        <!-- Center-bottom apartment line-art -->
        <g stroke-width="1.6">
          <rect
            x="720"
            y="746"
            width="236"
            height="132"
            pathLength="100"
            class="sketch-path"
            style="--d: 4.45s; --dur: 0.75s"
          />
          <rect
            x="716"
            y="740"
            width="244"
            height="8"
            pathLength="100"
            class="sketch-path"
            style="--d: 4.65s; --dur: 0.55s"
          />
          <line
            v-for="fl in 4"
            :key="`sk-apt-${fl}`"
            x1="762"
            :y1="768 + (fl - 1) * 26"
            x2="950"
            :y2="768 + (fl - 1) * 26"
            pathLength="100"
            stroke-width="1.15"
            class="sketch-path"
            :style="{ '--d': `${4.75 + fl * 0.08}s`, '--dur': '0.45s' }"
          />
        </g>

        <!-- Foreground trees line-art -->
        <g stroke-width="1.8">
          <path
            v-for="t in FOREGROUND_TREES"
            :key="`sk-${t.id}`"
            :d="t.path"
            pathLength="100"
            class="sketch-path"
            :style="{ '--d': `${t.sketchDelay}s`, '--dur': '0.85s' }"
          />
        </g>
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 8: GOLDEN SUNLIGHT BLOOM & ATMOSPHERE (13.4s-15.0s) -->
      <!-- ========================================================= -->
      <g class="sun-bloom-layer" pointer-events="none">
        <rect
          x="0"
          y="0"
          width="1600"
          height="900"
          fill="url(#sun-bloom)"
          style="mix-blend-mode: screen"
        />
        <!-- Diagonal soft sunshaft from top-right -->
        <polygon
          points="1600,0 1120,0 740,520 1600,460"
          fill="#fffef2"
          opacity="0.16"
          filter="url(#sun-haze-blur)"
          style="mix-blend-mode: screen"
        />
      </g>

      <!-- ========================================================= -->
      <!-- LAYER 9: TYPOGRAPHY (文案出来: 15.0s - 18.0s)              -->
      <!-- ========================================================= -->
      <g class="typography-layer" filter="url(#title-shadow)">
        <text
          x="800"
          y="482"
          text-anchor="middle"
          class="title-main"
          xml:space="preserve"
        >2027年 京都 </text>

        <text x="800" y="556" text-anchor="middle" class="title-sub">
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

.scene-svg {
  display: block;
  width: 100%;
  height: 100%;
}

/* ---------- Initial hidden states before playing ---------- */
.guide-lines {
  opacity: 0;
}

.sketch-path {
  stroke-dasharray: 102;
  stroke-dashoffset: 102;
  opacity: 0;
}

.sketch-master {
  opacity: 0.92;
}

.rough-item {
  opacity: 0;
}

.wash-clip-rect {
  transform-box: fill-box;
  transform-origin: left center;
  transform: scaleX(0);
}

.detail-item {
  opacity: 0;
}

.detail-layer {
  opacity: 0;
}

.sun-bloom-layer {
  opacity: 0;
}

.title-main {
  font-family: 'Noto Sans JP', 'Hiragino Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 118px;
  font-weight: 800;
  fill: #ffffff;
  letter-spacing: 0.03em;
  opacity: 0;
}

.title-sub {
  font-family: 'Space Grotesk', 'Noto Sans JP', 'Segoe UI', sans-serif;
  font-size: 37px;
  font-weight: 700;
  fill: #ffffff;
  letter-spacing: 0.085em;
}

.sub-char {
  opacity: 0;
}

/* ========================================================= */
/* ACTIVE TIMELINE (~18s total)                              */
/* Phase 1: 0.0s - 6.0s   Black line sketch                  */
/* Phase 2: 6.0s - 10.0s  Rough coloring                     */
/* Phase 3: 10.0s - 15.0s Detailed coloring & light bloom    */
/* Phase 4: 15.0s - 18.0s Typography reveal                  */
/* ========================================================= */

/* Guide lines appear briefly at start of sketch, fade out by 3.2s */
.is-playing .guide-lines {
  animation: guide-pulse 3.2s ease-out 0.05s forwards;
}

/* Phase 1: Ink line-art drawing */
.is-playing .sketch-path {
  animation: draw-ink var(--dur, 0.7s) cubic-bezier(0.32, 0.02, 0.25, 1) var(--d, 0s) forwards;
}

/* Soften black ink lines during Phase 3 (10.4s -> 13.8s) so detailed painting shines */
.is-playing .sketch-master {
  animation: soften-ink 3.4s ease-in-out 10.4s forwards;
}

/* Phase 2: Rough flat color wash */
.is-playing .wash-clip-rect {
  animation: sweep-sky 1.15s cubic-bezier(0.25, 0.8, 0.25, 1) 6.0s forwards;
}

.is-playing .rough-item {
  animation: rough-in 0.75s ease-out var(--d, 6.2s) forwards;
}

/* Phase 3: Detailed anime coloring & lighting */
.is-playing .detail-layer {
  animation: layer-reveal 0.9s ease-out var(--detail-delay, 10.1s) forwards;
}

.is-playing .detail-item {
  animation: detail-in 1.15s cubic-bezier(0.22, 0.61, 0.36, 1) var(--d, 10.5s) forwards;
}

.is-playing .sun-bloom-layer {
  animation: bloom-in 1.8s ease-out 13.3s forwards;
}

/* Phase 4: Typography reveal */
.is-playing .title-main {
  animation: title-emerge 1.45s cubic-bezier(0.16, 1, 0.3, 1) 15.0s forwards;
}

.is-playing .sub-char {
  animation: char-reveal 0.38s ease-out var(--cd, 16.2s) forwards;
}

/* ---------- Keyframes ---------- */
@keyframes guide-pulse {
  0% {
    opacity: 0;
  }
  18% {
    opacity: 0.42;
  }
  70% {
    opacity: 0.26;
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
    opacity: 0.1;
  }
}

@keyframes sweep-sky {
  0% {
    transform: scaleX(0);
  }
  100% {
    transform: scaleX(1);
  }
}

@keyframes rough-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

@keyframes layer-reveal {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

@keyframes detail-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

@keyframes bloom-in {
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
    transform: translateY(10px);
  }
  100% {
    opacity: 1;
    letter-spacing: 0.03em;
    transform: translateY(0);
  }
}

@keyframes char-reveal {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
</style>
