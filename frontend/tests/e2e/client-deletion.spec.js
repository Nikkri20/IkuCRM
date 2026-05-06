const { test, expect } = require("@playwright/test");
const { completeMockLogin, goToClientsTab } = require("./helpers/workspace");

test("deleted client disappears from the list", async ({ page }) => {
  const suffix = Date.now();
  const clientName = `Delete Me ${suffix}`;

  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.getByTestId("clients-add-button").click();
  const createClientModal = page.getByTestId("client-create-modal");
  await expect(createClientModal).toBeVisible();
  await page.getByTestId("client-create-name-input").fill(clientName);
  await page.getByTestId("client-create-save-button").click();
  await expect(createClientModal).toBeHidden();
  await expect(page.getByTestId("client-profile-view")).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByTestId("client-delete-button").click();

  await expect(page.getByTestId("client-profile-view")).toBeHidden();
  await expect(page.locator(".clients-page")).toBeVisible();

  await page.getByTestId("clients-search-input").fill(clientName);
  await expect(page.locator(".clients-row", { hasText: clientName })).toHaveCount(0);
});
