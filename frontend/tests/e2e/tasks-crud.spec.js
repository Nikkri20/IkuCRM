const { test, expect } = require("@playwright/test");
const { completeMockLogin, goToOrganizerTab, openFirstClientProfile } = require("./helpers/workspace");

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function createTask(page, { title, dueDateKey, description = "" }) {
  await page.getByTestId("client-task-add-button").click();
  const taskModal = page.getByTestId("client-task-modal");
  await expect(taskModal).toBeVisible();
  await page.getByTestId("client-task-title-input").fill(title);
  await page.getByTestId("client-task-date-input").fill(dueDateKey);
  if (description) {
    await page.getByTestId("client-task-description-input").fill(description);
  }
  await page.getByTestId("client-task-save-button").click();
  await expect(taskModal).toBeHidden();
}

test("client task can be created, edited and seen in organizer", async ({ page }) => {
  const now = new Date();
  const dueDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
  const dueDateKey = formatDateKey(dueDate);
  const uniqueSuffix = Date.now();
  const taskTitle = `Auto task ${uniqueSuffix}`;
  const updatedTaskTitle = `Updated task ${uniqueSuffix}`;
  const taskDescription = `Task description ${uniqueSuffix}`;
  const updatedTaskDescription = `Updated description ${uniqueSuffix}`;

  await completeMockLogin(page);
  await page.locator('[data-tab-button="clients"]').click();
  await openFirstClientProfile(page);

  await page.getByTestId("client-task-add-button").click();

  const taskModal = page.getByTestId("client-task-modal");
  await expect(taskModal).toBeVisible();
  await page.getByTestId("client-task-title-input").fill(taskTitle);
  await page.getByTestId("client-task-date-input").fill(dueDateKey);
  await page.getByTestId("client-task-description-input").fill(taskDescription);
  await page.getByTestId("client-task-save-button").click();

  await expect(taskModal).toBeHidden();
  const createdTaskCard = page.getByTestId("client-task-card").filter({ hasText: taskTitle }).first();
  await expect(createdTaskCard).toBeVisible();

  await createdTaskCard.click();
  await expect(taskModal).toBeVisible();
  await page.getByTestId("client-task-title-input").fill(updatedTaskTitle);
  await page.getByTestId("client-task-description-input").fill(updatedTaskDescription);
  await page.getByTestId("client-task-save-button").click();

  await expect(taskModal).toBeHidden();
  await expect(page.getByTestId("client-task-card").filter({ hasText: updatedTaskTitle }).first()).toBeVisible();
  await expect(page.getByTestId("client-task-card").filter({ hasText: updatedTaskDescription }).first()).toBeVisible();

  await goToOrganizerTab(page);
  await expect(page.locator(".organizer-calendar__task").filter({ hasText: updatedTaskTitle }).first()).toBeVisible();
});

test("completed task shows Завершено badge in client profile", async ({ page }) => {
  const now = new Date();
  const dueDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3);
  const taskTitle = `Complete test ${Date.now()}`;

  await completeMockLogin(page);
  await page.locator('[data-tab-button="clients"]').click();
  await openFirstClientProfile(page);

  await createTask(page, { title: taskTitle, dueDateKey: formatDateKey(dueDate) });

  const taskCard = page.getByTestId("client-task-card").filter({ hasText: taskTitle }).first();
  await expect(taskCard).toBeVisible();

  await taskCard.click();
  const taskModal = page.getByTestId("client-task-modal");
  await expect(taskModal).toBeVisible();
  await expect(page.getByTestId("client-task-complete-button")).toBeVisible();
  await page.getByTestId("client-task-complete-button").click();

  await expect(taskModal).toBeHidden();
  await expect(taskCard).toBeVisible();
  await expect(taskCard).toHaveClass(/client-task-card--completed/);
  await expect(taskCard.getByText("Завершено")).toBeVisible();
});

test("completed task is not shown in organizer upcoming tasks", async ({ page }) => {
  const now = new Date();
  const dueDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4);
  const taskTitle = `Upcoming filter test ${Date.now()}`;

  await completeMockLogin(page);
  await page.locator('[data-tab-button="clients"]').click();
  await openFirstClientProfile(page);

  await createTask(page, { title: taskTitle, dueDateKey: formatDateKey(dueDate) });

  const taskCard = page.getByTestId("client-task-card").filter({ hasText: taskTitle }).first();
  await taskCard.click();
  const taskModal = page.getByTestId("client-task-modal");
  await expect(taskModal).toBeVisible();
  await page.getByTestId("client-task-complete-button").click();
  await expect(taskModal).toBeHidden();

  await goToOrganizerTab(page);
  const upcomingSection = page.locator(".organizer-agenda-panel__section").nth(1);
  await expect(upcomingSection.getByTestId("organizer-task-card").filter({ hasText: taskTitle })).toHaveCount(0);
});

test("complete button is hidden for already completed tasks", async ({ page }) => {
  const now = new Date();
  const dueDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5);
  const taskTitle = `Already done test ${Date.now()}`;

  await completeMockLogin(page);
  await page.locator('[data-tab-button="clients"]').click();
  await openFirstClientProfile(page);

  await createTask(page, { title: taskTitle, dueDateKey: formatDateKey(dueDate) });

  const taskCard = page.getByTestId("client-task-card").filter({ hasText: taskTitle }).first();
  await taskCard.click();
  const taskModal = page.getByTestId("client-task-modal");
  await expect(taskModal).toBeVisible();
  await page.getByTestId("client-task-complete-button").click();
  await expect(taskModal).toBeHidden();

  await taskCard.click();
  await expect(taskModal).toBeVisible();
  await expect(page.getByTestId("client-task-complete-button")).toBeHidden();
});
