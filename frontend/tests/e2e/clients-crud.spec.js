const { test, expect } = require("@playwright/test");
const { completeMockLogin, goToClientsTab } = require("./helpers/workspace");

test("create client flow and profile edit stay usable", async ({ page }) => {
  const uniqueSuffix = Date.now();
  const clientName = `Auto Client ${uniqueSuffix}`;
  const updatedCity = `City ${uniqueSuffix}`;
  const updatedEmail = `auto-${uniqueSuffix}@example.com`;

  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.getByTestId("clients-add-button").click();

  const createClientModal = page.getByTestId("client-create-modal");
  await expect(createClientModal).toBeVisible();

  await page.getByTestId("client-create-name-input").fill(clientName);
  await page.getByTestId("client-create-save-button").click();

  await expect(createClientModal).toBeHidden();
  await expect(page.getByTestId("client-profile-view")).toBeVisible();
  await expect(page.getByTestId("client-profile-title")).toHaveText(clientName);

  await page.getByTestId("client-profile-edit-button").click();

  await page.getByTestId("client-profile-input-city").fill(updatedCity);
  await page.getByTestId("client-profile-input-email").fill(updatedEmail);
  await page.getByTestId("client-profile-save-button").click();

  await expect(page.getByTestId("client-profile-readonly-city")).toHaveText(updatedCity);
  await expect(page.getByTestId("client-profile-readonly-email")).toHaveText(updatedEmail);

  await page.getByTestId("client-profile-back-button").click();
  await expect(page.locator(".clients-page")).toBeVisible();

  const searchInput = page.getByTestId("clients-search-input");
  await searchInput.fill(clientName);
  await expect(page.locator(".clients-row")).toHaveCount(1);
  await expect(page.locator(".clients-row").first()).toContainText(clientName);
});

test("save button is disabled when client name is empty", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.getByTestId("clients-add-button").click();
  const createClientModal = page.getByTestId("client-create-modal");
  await expect(createClientModal).toBeVisible();

  const saveButton = page.getByTestId("client-create-save-button");
  await expect(saveButton).toBeDisabled();

  await page.getByTestId("client-create-name-input").fill("  ");
  await expect(saveButton).toBeDisabled();

  await page.getByTestId("client-create-name-input").fill("Иванов Иван");
  await expect(saveButton).toBeEnabled();
});
