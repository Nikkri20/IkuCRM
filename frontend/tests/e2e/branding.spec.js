const { test, expect } = require("@playwright/test");

test("site icon stays fixed when theme and accent change", async ({ page, request }) => {
  await page.goto("/pages/clients.html");
  await expect(page.locator(".sidebar__inner")).toBeVisible();
  await page.waitForFunction(() => {
    const state = window.Alpine?.$data?.(document.body) || document.body._x_dataStack?.[0];
    return Boolean(state?.setAccent && state?.toggleTheme);
  });

  const favicon = page.locator('link[rel="icon"]');
  const shortcutIcon = page.locator('link[rel="shortcut icon"]');
  const initialHref = await favicon.getAttribute("href");
  const initialShortcutHref = await shortcutIcon.getAttribute("href");

  expect(initialHref).toContain("favicon.svg");
  expect(initialHref).not.toContain("data:image/svg+xml");
  expect(initialShortcutHref).toBe(initialHref);

  await page.evaluate(() => {
    const state = window.Alpine?.$data?.(document.body) || document.body._x_dataStack?.[0];
    state.setAccent("orange");
    state.toggleTheme();
  });

  await expect(favicon).toHaveAttribute("href", initialHref);
  await expect(shortcutIcon).toHaveAttribute("href", initialHref);

  const faviconResponse = await request.get("/assets/branding/favicon.svg?v=20260504-02");
  expect(faviconResponse.ok()).toBeTruthy();

  const faviconSvg = await faviconResponse.text();
  expect(faviconSvg).toContain('fill="#f5ffff"');
  expect(faviconSvg).toContain('fill="#0fb1bc"');
  expect(faviconSvg).not.toContain("#f59e0b");
  expect(faviconSvg).not.toContain("#8b5cf6");
  expect(faviconSvg).not.toContain("#ef4444");
  expect(faviconSvg).not.toContain("#10b981");
});
