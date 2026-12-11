import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) {
            return 'three-core'
          }
          if (id.includes('node_modules/@react-three')) {
            return 'three-fiber'
          }
          if (
            id.includes('node_modules/gsap') ||
            id.includes('node_modules/motion') ||
            id.includes('node_modules/lenis')
          ) {
            return 'animation'
          }
          if (id.includes('node_modules/@supabase')) {
            return 'supabase'
          }
          if (id.includes('node_modules/react-router')) {
            return 'router'
          }
          return undefined
        },
      },
    },
  },
})
