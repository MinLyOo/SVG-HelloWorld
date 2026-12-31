<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import KyotoTimelapse from './components/KyotoTimelapse.vue'

const playing = ref(false)
const sketchMarkup = ref('')
const roughMarkup = ref('')
const detailMarkup = ref('')

async function loadSvg(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`)
  return res.text()
}

onMounted(async () => {
  const fontsReady =
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
  const fontTimeout = new Promise((resolve) => setTimeout(resolve, 1400))

  // Preload & cache all three vector SVG layers and web fonts before starting animation
  const [sketch, rough, detail] = await Promise.all([
    loadSvg('/svg/sketch.svg'),
    loadSvg('/svg/rough.svg'),
    loadSvg('/svg/detail.svg'),
    Promise.race([fontsReady, fontTimeout]),
  ])

  sketchMarkup.value = sketch
  roughMarkup.value = rough
  detailMarkup.value = detail

  await nextTick()

  // Wait two frames so the SVG DOM is committed cleanly before launching the 18s timeline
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
      :detail-markup="detailMarkup"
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
