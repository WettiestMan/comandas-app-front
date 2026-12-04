/// <reference types="vitest/config" />
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // Bind mounts on Docker Desktop for Mac don't always propagate native
    // fs-event notifications into the Linux VM, so HMR can silently stop
    // detecting changes. Polling is only turned on inside the dev container
    // (via VITE_DOCKER_DEV, set in compose.yaml) — native `npm run dev`
    // on the host keeps using normal, cheaper fs events.
    watch: process.env.VITE_DOCKER_DEV
      ? { usePolling: true, interval: 300 }
      : undefined,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'], 
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['**/*.test.{ts,tsx}', 'src/**/setup.ts'],
    }
  },
})
