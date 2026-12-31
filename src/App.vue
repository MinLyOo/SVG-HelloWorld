<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import KyotoTimelapse from './components/KyotoTimelapse.vue'

const assetsReady = ref(false)
const hasStarted = ref(false)
const isPortraitMobile = ref(false)

const sketchMarkup = ref('')
const roughImage = ref<HTMLImageElement | null>(null)
const midImage = ref<HTMLImageElement | null>(null)
const detailImage = ref<HTMLImageElement | null>(null)

function checkOrientation() {
  const w = window.innerWidth
  const h = window.innerHeight
  isPortraitMobile.value = h > w && w <= 920
}

// Start animation automatically once assets are cached AND device is in landscape
const shouldPlay = computed(() => hasStarted.value)

function tryStartPlayback() {
  if (hasStarted.value || !assetsReady.value || isPortraitMobile.value) return
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!isPortraitMobile.value && assetsReady.value) {
        hasStarted.value = true
      }
    })
  })
}

async function loadSvgText(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`)
  return res.text()
}

async function loadDecodedSvgImage(url: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.decoding = 'async'
  img.src = url
  if (typeof img.decode === 'function') {
    await img.decode()
  } else {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = (e) => reject(e)
    })
  }
  return img
}

function handleOrientationUpdate() {
  checkOrientation()
  // Re-check after a short tick for mobile browsers whose innerWidth/Height settle asynchronously
  window.setTimeout(() => {
    checkOrientation()
    tryStartPlayback()
  }, 120)
}

watch([assetsReady, isPortraitMobile], () => {
  tryStartPlayback()
})

onMounted(async () => {
  checkOrientation()
  window.addEventListener('resize', handleOrientationUpdate)
  window.addEventListener('orientationchange', handleOrientationUpdate)

  const fontsReady =
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
  const fontTimeout = new Promise((resolve) => setTimeout(resolve, 1400))

  // Preload & decode all SVG layers in the background even while portrait prompt is shown
  const [sketch, rough, mid, detail] = await Promise.all([
    loadSvgText('/svg/sketch.svg'),
    loadDecodedSvgImage('/svg/rough.svg'),
    loadDecodedSvgImage('/svg/mid.svg'),
    loadDecodedSvgImage('/svg/detail.svg'),
    Promise.race([fontsReady, fontTimeout]),
  ])

  sketchMarkup.value = sketch
  roughImage.value = rough
  midImage.value = mid
  detailImage.value = detail

  await nextTick()
  assetsReady.value = true
  tryStartPlayback()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleOrientationUpdate)
  window.removeEventListener('orientationchange', handleOrientationUpdate)
})
</script>

<template>
  <main class="app-shell">
    <KyotoTimelapse
      :playing="shouldPlay"
      :sketch-markup="sketchMarkup"
      :rough-image="roughImage"
      :mid-image="midImage"
      :detail-image="detailImage"
    />

    <!-- Portrait orientation prompt for mobile devices -->
    <Transition name="prompt-fade">
      <div
        v-if="isPortraitMobile"
        class="rotate-prompt"
        role="status"
        aria-live="polite"
      >
        <div class="rotate-card">
          <p class="rotate-kaomoji" aria-hidden="true">૮₍ ˃ ⌑ ˂ഃ ₎ა</p>

          <svg
            class="rotate-icon"
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden="true"
          >
            <!-- Animated phone rotating counter-clockwise (to the left) from portrait to landscape -->
            <g class="phone-body">
              <rect
                x="30"
                y="21"
                width="20"
                height="38"
                rx="4"
                stroke="#2c3a52"
                stroke-width="2.4"
                fill="#ffffff"
              />
              <line
                x1="36.5"
                y1="25.5"
                x2="43.5"
                y2="25.5"
                stroke="#8a99b2"
                stroke-width="1.8"
                stroke-linecap="round"
              />
              <circle cx="40" cy="54" r="1.5" fill="#8a99b2" />
            </g>
            <!-- Counter-clockwise rotation arrow offset cleanly outside the phone sweep radius -->
            <path
              d="M 43 10.5 A 29.5 29.5 0 0 0 11.5 32.5"
              stroke="#5c82c4"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <polyline
              points="7.8,28 11.5,33.2 16.4,29.6"
              stroke="#5c82c4"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>

          <p class="rotate-title">在横屏状态下效果最佳</p>
          <p class="rotate-sub">
            {{ assetsReady ? '请旋转手机至横屏，画面将自动开始绘制' : '正在加载画作资源，旋转至横屏即可开始' }}
          </p>
          <p class="rotate-tip">Tip：使用电脑端访问可获得最佳画质与细节体验</p>
        </div>
      </div>
    </Transition>
  </main>
</template>

<style scoped>
.app-shell {
  position: relative;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background-color: #faf9f5;
}

.rotate-prompt {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: linear-gradient(180deg, #faf9f5 0%, #eef3f9 100%);
}

.rotate-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  max-width: 300px;
}

.rotate-kaomoji {
  font-size: 22px;
  line-height: 1.2;
  color: #334155;
  margin-bottom: 12px;
  letter-spacing: 0.02em;
}

.rotate-icon {
  width: 84px;
  height: 84px;
  margin-bottom: 16px;
}

.phone-body {
  transform-box: fill-box;
  transform-origin: center center;
  animation: tilt-landscape 2.6s ease-in-out infinite;
}

.rotate-title {
  font-family: 'Noto Sans JP', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 20px;
  font-weight: 700;
  color: #1e293b;
  letter-spacing: 0.04em;
  margin-bottom: 8px;
}

.rotate-sub {
  font-family: 'Noto Sans JP', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 13px;
  line-height: 1.6;
  color: #64748b;
}

.rotate-tip {
  margin-top: 16px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(92, 130, 196, 0.08);
  font-family: 'Noto Sans JP', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 11.5px;
  line-height: 1.5;
  color: #6b7d99;
}

.prompt-fade-enter-active,
.prompt-fade-leave-active {
  transition: opacity 0.45s ease;
}

.prompt-fade-enter-from,
.prompt-fade-leave-to {
  opacity: 0;
}

@keyframes tilt-landscape {
  0%,
  18% {
    transform: rotate(0deg);
  }
  48%,
  72% {
    transform: rotate(-90deg);
  }
  92%,
  100% {
    transform: rotate(0deg);
  }
}
</style>
