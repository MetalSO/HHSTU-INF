import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testIgnore: '**/unit/**',
  use: { channel: process.platform === 'win32' ? 'msedge' : undefined },
  globalSetup: './tests/preview.mjs',
})
