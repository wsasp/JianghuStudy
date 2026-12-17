import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  esbuild: { jsx: 'automatic' },
  plugins: mode === 'android' ? [] : [VitePWA({
    registerType: 'prompt',
    injectRegister: false,
    manifest: {
      id: './', start_url: './', scope: './',
      name: '成长手账', short_name: '成长手账', lang: 'zh-CN',
      description: '家庭离线学习工作台',
      display: 'standalone',
      background_color: '#101b17', theme_color: '#101b17',
      icons: [
        { src: 'app-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'app-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    },
    workbox: {
      cleanupOutdatedCaches: true,
      clientsClaim: true,
      globPatterns: ['**/*.{html,js,css,woff2,png,webmanifest}'],
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      navigateFallback: 'index.html',
    },
  })],
}))
