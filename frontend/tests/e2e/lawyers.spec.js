const { test, expect } = require("@playwright/test");
const { completeMockLogin, goToLawyersTab } = require("./helpers/workspace");

test("lawyers board filters, profile view and invite flow stay alive", async ({ page }) => {
  await completeMockLogin(page);
  await goToLawyersTab(page);

  const regionTrigger = page.getByTestId("lawyers-region-trigger");
  await regionTrigger.click();
  const regionOptions = page.getByTestId("lawyers-region-option");
  await expect(regionOptions.first()).toBeVisible();
  await regionOptions.nth(1).click();
  await expect(page.getByTestId("lawyers-region-trigger")).not.toContainText("Все области");

  const firstLawyerCard = page.getByTestId("lawyer-card").first();
  await expect(firstLawyerCard).toBeVisible();
  await firstLawyerCard.click();
  await expect(page.getByTestId("lawyer-profile-view")).toBeVisible();
  await expect(page.getByTestId("lawyer-profile-title")).not.toBeEmpty();
  await page.locator(".lawyer-profile-view__back").click();
  await expect(page.getByTestId("lawyer-card").first()).toBeVisible();

  await page.getByTestId("lawyers-invite-button").click();
  const inviteModal = page.getByTestId("lawyer-invite-modal");
  await expect(inviteModal).toBeVisible();
  await inviteModal.getByTestId("lawyer-invite-close-button").click();
  await expect(inviteModal).toBeHidden();
});
