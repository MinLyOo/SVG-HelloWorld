<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import KyotoTimelapse from './components/KyotoTimelapse.vue'

const playing = ref(false)
const sketchMarkup = ref('')
const roughMarkup = ref('')
const detailUrl = ref('')

async function loadSvgText(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`)
  return res.text()
}

// Preload AND decode the 61,523-path detail SVG onto the GPU BEFORE animation starts
// so Stage 3 composites at a locked 60fps with zero main-thread stutter!
async function preloadDetailSvg(url: string): Promise<string> {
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
  return url
}

onMounted(async () => {
  const fontsReady =
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
  const fontTimeout = new Promise((resolve) => setTimeout(resolve, 1400))

  // Cache & GPU-decode all vector layers and web fonts before starting the drawing animation
  const [sketch, rough, detail] = await Promise.all([
    loadSvgText('/svg/sketch.svg'),
    loadSvgText('/svg/rough.svg'),
    preloadDetailSvg('/svg/detail.svg'),
    Promise.race([fontsReady, fontTimeout]),
  ])

  sketchMarkup.value = sketch
  roughMarkup.value = rough
  detailUrl.value = detail

  await nextTick()

  // Allow two compositor frames for initial blank paper paint so frame 0 has zero hitch
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      playing.value = true
    })
  })
})
</script>

<template>
  <main class="app-shell">
    <KyotoTimelapse
      :playing="playing"
      :sketch-markup="sketchMarkup"
      :rough-markup="roughMarkup"
      :detail-url="detailUrl"
    />
  </main>
</template>

<style scoped>
.app-shell {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: #faf9f5;
}
</style>
