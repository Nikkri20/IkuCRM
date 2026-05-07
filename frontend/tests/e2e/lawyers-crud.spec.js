const { test, expect } = require("@playwright/test");
const { completeMockLogin, goToLawyersTab } = require("./helpers/workspace");

async function createLawyer(page, { name, email, isRegional = false }) {
  await page.getByTestId("lawyers-invite-button").click();
  const inviteModal = page.getByTestId("lawyer-invite-modal");
  await expect(inviteModal).toBeVisible();
  await page.getByTestId("lawyer-invite-name-input").fill(name);
  await page.getByTestId("lawyer-invite-email-input").fill(email);
  if (isRegional) {
    await page.getByTestId("lawyer-invite-regional-toggle").check({ force: true });
    const regionOption = page.getByTestId("lawyer-invite-region-option").first();
    await expect(regionOption).toBeVisible();
    await regionOption.click();
  }
  await page.getByTestId("lawyer-invite-create-button").click();
  await expect(page.getByTestId("lawyer-invite-link")).toBeVisible();
  await page.getByTestId("lawyer-invite-open-card-button").click();
  await expect(inviteModal).toBeHidden();

  const lawyersSearchInput = page.getByTestId("lawyers-search-input");
  await expect(lawyersSearchInput).toBeVisible();
  await lawyersSearchInput.fill(email);
  const lawyerCard = page.getByTestId("lawyer-card").filter({ hasText: name }).first();
  await expect(lawyerCard).toBeVisible();
  await lawyersSearchInput.fill("");
  return lawyerCard;
}

test("lawyer invitation flow creates a new lawyer row", async ({ page }) => {
  const uniqueSuffix = Date.now();
  const lawyerName = `Autotest Lawyer ${uniqueSuffix}`;
  const lawyerEmail = `autotest-lawyer-${uniqueSuffix}@example.com`;

  await completeMockLogin(page);
  await goToLawyersTab(page);

  const lawyerCard = await createLawyer(page, { name: lawyerName, email: lawyerEmail });

  await expect(lawyerCard).toContainText(lawyerEmail);
});

test("lawyer profile opens from the board", async ({ page }) => {
  const suffix = Date.now();
  const lawyerName = `Profile Test ${suffix}`;
  const lawyerEmail = `profile-${suffix}@example.com`;

  await completeMockLogin(page);
  await goToLawyersTab(page);

  const lawyerCard = await createLawyer(page, { name: lawyerName, email: lawyerEmail });
  await lawyerCard.click();

  await expect(page.getByTestId("lawyer-profile-view")).toBeVisible();
  await expect(page.getByTestId("lawyer-profile-title")).toHaveText(lawyerName);
});

test("lawyer regional status can be toggled in profile", async ({ page }) => {
  const suffix = Date.now();
  const lawyerName = `Regional Test ${suffix}`;
  const lawyerEmail = `regional-${suffix}@example.com`;

  await completeMockLogin(page);
  await goToLawyersTab(page);

  const lawyerCard = await createLawyer(page, { name: lawyerName, email: lawyerEmail });
  await lawyerCard.click();

  await expect(page.getByTestId("lawyer-profile-view")).toBeVisible();
  await expect(page.getByTestId("lawyer-regional-toggle")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByTestId("lawyer-regional-toggle").click();

  await expect(page.getByTestId("lawyer-profile-view")).toContainText("Региональный");
});

test("subordinate can be assigned to a regional lawyer", async ({ page }) => {
  const suffix = Date.now();
  const managerName = `Manager ${suffix}`;
  const managerEmail = `manager-${suffix}@example.com`;
  const subordinateName = `Sub ${suffix}`;
  const subordinateEmail = `sub-${suffix}@example.com`;

  await completeMockLogin(page);
  await goToLawyersTab(page);

  await createLawyer(page, { name: subordinateName, email: subordinateEmail });
  const managerCard = await createLawyer(page, { name: managerName, email: managerEmail, isRegional: true });
  await managerCard.click();

  await expect(page.getByTestId("lawyer-profile-view")).toBeVisible();
  await page.getByTestId("lawyer-team-add-button").click();
  const subordinateOption = page.getByTestId("lawyer-subordinate-option").filter({ hasText: subordinateName }).first();
  await expect(subordinateOption).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await subordinateOption.click();
  await expect(subordinateOption).toHaveClass(/lawyer-profile-picker__row--active/);
});

test("pending lawyer can be found from the board", async ({ page }) => {
  const suffix = Date.now();
  const lawyerName = `Pending Test ${suffix}`;
  const lawyerEmail = `pending-${suffix}@example.com`;

  await completeMockLogin(page);
  await goToLawyersTab(page);

  const lawyerCard = await createLawyer(page, { name: lawyerName, email: lawyerEmail });

  await expect(lawyerCard).toBeVisible();
  await expect(lawyerCard).toContainText(lawyerEmail);
});
