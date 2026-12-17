import { defineConfig } from '@playwright/test'

export default defineConfig({
  testMatch: '**/*.spec.js',
  use: { baseURL: 'http://127.0.0.1:4174', channel: process.env.STUDY_TEST_BROWSER_CHANNEL || undefined },
  webServer: {
    command: 'npm run preview -- --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
  },
})
