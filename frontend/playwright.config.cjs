const { defineConfig } = require("@playwright/test");

const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:4273";
const browserChannel = process.env.PLAYWRIGHT_BROWSER_CHANNEL;
const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH;

module.exports = defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  timeout: 30_000,
  workers: 1,
  expect: {
    timeout: 5_000
  },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: process.env.CI ? "retain-on-failure" : "off"
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        ...(browserChannel ? { channel: browserChannel } : {}),
        ...(executablePath ? { executablePath } : {})
      }
    }
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run serve:test",
        cwd: __dirname,
        url: `${baseURL}/index.html`,
        reuseExistingServer: !process.env.CI,
        timeout: 30_000
      }
});
