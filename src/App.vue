<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import KyotoTimelapse from './components/KyotoTimelapse.vue'

const playing = ref(false)
const sketchMarkup = ref('')
const roughImage = ref<HTMLImageElement | null>(null)
const midImage = ref<HTMLImageElement | null>(null)
const detailImage = ref<HTMLImageElement | null>(null)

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

onMounted(async () => {
  const fontsReady =
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
  const fontTimeout = new Promise((resolve) => setTimeout(resolve, 1400))

  // Cache & decode all pure SVG layers (sketch + 3 coloring rounds) and fonts before playback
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
      :mid-image="midImage"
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
