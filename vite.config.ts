import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/phys-a2-cram/',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
