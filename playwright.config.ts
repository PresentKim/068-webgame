import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  outputDir: ".playwright-results",
  timeout: 30000,
  use: {
    locale: "ko-KR",
    baseURL: "http://localhost:5189",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run preview -- --port 5189 --strictPort",
    url: "http://localhost:5189",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    {
      name: "mobile",
      use: {
        isMobile: true,
        hasTouch: true,
        viewport: { width: 375, height: 812 },
      },
    },
  ],
});
