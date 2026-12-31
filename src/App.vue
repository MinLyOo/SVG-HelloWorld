<script setup lang="ts">
import { onMounted, ref } from 'vue'
import KyotoTimelapse from './components/KyotoTimelapse.vue'

const playing = ref(false)

onMounted(async () => {
  // Wait for page load & web fonts to be cached/ready (with a 1.2s fallback timeout)
  const fontsReady =
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
  const timeout = new Promise((resolve) => setTimeout(resolve, 1200))

  await Promise.race([fontsReady, timeout])

  // Wait two animation frames so initial blank paper state is painted cleanly
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      playing.value = true
    })
  })
})
</script>

<template>
  <main class="app-shell">
    <KyotoTimelapse :playing="playing" />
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
