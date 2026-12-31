<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import KyotoTimelapse from './components/KyotoTimelapse.vue'

const playing = ref(false)
const sketchMarkup = ref('')
const roughImage = ref<HTMLImageElement | null>(null)
const detailImage = ref<HTMLImageElement | null>(null)

async function loadSvgText(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`)
  return res.text()
}

// Preload AND decode pure SVG vector assets before starting animation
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

onMounted(async () => {
  const fontsReady =
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
  const fontTimeout = new Promise((resolve) => setTimeout(resolve, 1400))

  // Cache & decode all three pure SVG layers and web fonts before launching the time-lapse
  const [sketch, rough, detail] = await Promise.all([
    loadSvgText('/svg/sketch.svg'),
    loadDecodedSvgImage('/svg/rough.svg'),
    loadDecodedSvgImage('/svg/detail.svg'),
    Promise.race([fontsReady, fontTimeout]),
  ])

  sketchMarkup.value = sketch
  roughImage.value = rough
  detailImage.value = detail

  await nextTick()

  // Wait two frames so initial warm paper & pre-rendered offscreen buffers are settled cleanly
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
      :rough-image="roughImage"
      :detail-image="detailImage"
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
