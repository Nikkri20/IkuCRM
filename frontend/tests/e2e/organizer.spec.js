const { test, expect } = require("@playwright/test");
const { completeMockLogin, goToOrganizerTab } = require("./helpers/workspace");

test("organizer calendar and day modal keep task interactions stable", async ({ page }) => {
  await completeMockLogin(page);
  await goToOrganizerTab(page);

  const calendarDayWithTasks = page.locator(".organizer-calendar__day").filter({
    has: page.locator(".organizer-calendar__task")
  }).first();
  await expect(calendarDayWithTasks).toBeVisible();
  await calendarDayWithTasks.click();

  const dayModal = page.locator(".organizer-day-modal");
  await expect(dayModal).toBeVisible();
  await expect(dayModal.locator("h2")).not.toBeEmpty();

  const dayTaskCards = page.getByTestId("organizer-day-task-card");
  if (await dayTaskCards.count()) {
    const firstDayTask = dayTaskCards.first();
    await expect(firstDayTask).toBeVisible();
    await firstDayTask.locator(".organizer-day-task__client-link").click();
    await expect(page.getByTestId("client-profile-view")).toBeVisible();
  }
});
