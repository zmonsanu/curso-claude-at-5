import { defineConfig, devices } from '@playwright/test'

// Recorridos e2e de web-admin. No forman parte de `npm test`: necesitan la API,
// el frontend y la base de datos sembrada (`npm run seed`).
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  outputDir: './test-results',
  timeout: 180_000,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4200',
    viewport: { width: 1280, height: 800 },
    launchOptions: { slowMo: 120 }
  },
  webServer: [
    {
      command: 'npm run dev:api',
      cwd: '../..',
      url: 'http://localhost:3000/health',
      reuseExistingServer: true,
      timeout: 120_000
    },
    {
      command: 'npm run dev:admin',
      cwd: '../..',
      url: 'http://localhost:4200',
      reuseExistingServer: true,
      timeout: 180_000
    }
  ]
})
