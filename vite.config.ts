import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const umamiSrc = env.VITE_UMAMI_SCRIPT_URL?.trim()
  const umamiId = env.VITE_UMAMI_WEBSITE_ID?.trim()
  const umamiDomains = env.VITE_UMAMI_DOMAINS?.trim()

  return {
    plugins: [
      vue(),
      {
        name: 'inject-umami-analytics',
        transformIndexHtml() {
          if (!umamiSrc || !umamiId) return []
          const attrs: Record<string, string | boolean> = {
            defer: true,
            src: umamiSrc,
            'data-website-id': umamiId,
          }
          if (umamiDomains) {
            attrs['data-domains'] = umamiDomains
          }
          return [
            {
              tag: 'script',
              attrs,
              injectTo: 'head',
            },
          ]
        },
      },
    ],
    base: '/',
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false,
      minify: 'esbuild',
    },
  }
})
