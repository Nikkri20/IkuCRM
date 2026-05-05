const { expect } = require("@playwright/test");

async function completeMockLogin(page) {
  await page.goto("/index.html");
  await expect(page.locator(".auth-form")).toBeVisible();
  await page.waitForFunction(() => {
    const authRoot = document.querySelector("[x-data='authPage()']");
    const state = authRoot?._x_dataStack?.[0];
    return state && state.isBootstrapping === false;
  });

  await page.locator("#email").fill("demo@example.com");
  await page.locator("#password").fill("demo-password");
  const submitButton = page.locator('.auth-form button[type="submit"]');
  await expect(submitButton).toBeEnabled();
  await submitButton.click();

  const codeCells = page.locator("[data-code-cell]");
  await expect(codeCells).toHaveCount(6);
  await expect(codeCells.first()).toBeVisible();

  for (let index = 0; index < 6; index += 1) {
    await codeCells.nth(index).fill(String((index % 9) + 1));
  }

  await expect(submitButton).toBeEnabled();
  await submitButton.click();
  await page.waitForURL(/clients\.html(?:#.*)?$/);
}

async function goToClientsTab(page) {
  await page.locator('[data-tab-button="clients"]').click();
  await expect(page.locator(".clients-page")).toBeVisible();
}

async function goToLawyersTab(page) {
  await page.locator('[data-tab-button="lawyers"]').click();
  await expect(page.locator(".lawyers-page")).toBeVisible();
}

async function goToOrganizerTab(page) {
  await page.locator('[data-tab-button="organizer"]').click();
  await expect(page.locator(".organizer-page")).toBeVisible();
}

async function openFirstClientProfile(page) {
  const firstClientRow = page.locator(".clients-row").first();
  const clientName = ((await firstClientRow.locator(".clients-cell__title").textContent()) || "").trim();
  await firstClientRow.click();
  await expect(page.getByTestId("client-profile-view")).toBeVisible();
  await expect(page.getByTestId("client-profile-title")).toHaveText(clientName);
  return clientName;
}

module.exports = {
  completeMockLogin,
  goToClientsTab,
  goToLawyersTab,
  goToOrganizerTab,
  openFirstClientProfile
};
