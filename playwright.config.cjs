const { defineConfig } = require('@playwright/test')

function preview(port, dir) {
  return {
    command: `node scripts/ci/preview.mjs ${port} "${dir}"`,
    url: `http://127.0.0.1:${port}/api/health`,
    timeout: 30_000,
  }
}

module.exports = defineConfig({
  testDir: 'tests/browser',
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    timezoneId: 'Asia/Seoul',
    locale: 'en-US',
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: [
    preview(4173, 'dist'),
    ...(process.env.BASE_DIST ? [preview(4174, process.env.BASE_DIST)] : []),
  ],
})
