import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:4177/dist/',
    launchOptions: {
      executablePath: process.env.BROWSER_EXECUTABLE || undefined
    }
  },
  webServer: {
    command: 'python3 -m http.server 4177 --bind 127.0.0.1',
    url: 'http://127.0.0.1:4177/dist/'
  }
});
