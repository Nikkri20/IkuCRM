const { test, expect } = require("@playwright/test");
const { completeMockLogin, openFirstClientProfile } = require("./helpers/workspace");

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateLabel(date, locale = "ru-RU") {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long"
  }).format(date);
}

test("@smoke organizer, clients, lawyers and client tasks stay alive", async ({ page }) => {
  const now = new Date();
  const taskDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 9);
  const taskDateKey = formatDateKey(taskDate);
  const taskTitle = `Smoke задача ${Date.now()}`;
  const taskDescription = "Проверка сквозного сценария задач клиента через профиль и органайзер.";
  const taskDateLabel = formatDateLabel(taskDate);

  await completeMockLogin(page);

  await expect(page.locator(".organizer-page")).toBeVisible();
  await expect(page.locator('[data-tab-button="organizer"]')).toHaveClass(/sidebar__item--active/);
  await expect(page.locator(".organizer-calendar-panel__nav").first()).toHaveAttribute("title", "Предыдущий месяц");

  const sidebarInner = page.locator(".sidebar__inner");
  const organizerPage = page.locator(".organizer-page");
  const organizerLayout = page.locator(".organizer-layout");
  const organizerCalendarPanel = page.locator(".organizer-calendar-panel");
  const workspacePanel = page.locator(".workspace__panel--clients");
  const sidebarInnerBox = await sidebarInner.boundingBox();
  const organizerPageBox = await organizerPage.boundingBox();
  const organizerLayoutBox = await organizerLayout.boundingBox();
  const organizerCalendarPanelBox = await organizerCalendarPanel.boundingBox();
  const workspacePanelInitialBox = await workspacePanel.boundingBox();
  expect(sidebarInnerBox).not.toBeNull();
  expect(organizerPageBox).not.toBeNull();
  expect(organizerLayoutBox).not.toBeNull();
  expect(organizerCalendarPanelBox).not.toBeNull();
  expect(workspacePanelInitialBox).not.toBeNull();
  const organizerGapFromSidebar = organizerPageBox.x - (sidebarInnerBox.x + sidebarInnerBox.width);
  expect(organizerGapFromSidebar).toBeGreaterThanOrEqual(24);
  expect(organizerGapFromSidebar).toBeLessThanOrEqual(40);
  expect(organizerCalendarPanelBox.x + organizerCalendarPanelBox.width).toBeLessThanOrEqual(workspacePanelInitialBox.x + workspacePanelInitialBox.width + 1);

  await page.locator('[data-tab-button="clients"]').click();
  await expect(page.locator(".clients-page")).toBeVisible();
  await expect(page.locator('[data-tab-button="clients"]')).toHaveClass(/sidebar__item--active/);
  await expect(page.getByTestId("clients-add-button")).toHaveAttribute("title", "Добавить клиента");
  await expect(page.locator(".clients-pagination__button").first()).toHaveAttribute("title", "Предыдущая страница");

  await openFirstClientProfile(page);
  await page.goBack();
  await expect(page.locator(".clients-page")).toBeVisible();
  await page.goForward();
  await expect(page.locator(".client-profile-view")).toBeVisible();

  const profileCard = page.locator(".client-profile-card");
  const profileSide = page.locator(".client-profile-side");
  const lawyerPanel = page.getByTestId("client-profile-lawyer-trigger");
  const filesPanel = page.locator(".client-profile-files");
  const tasksPanel = page.locator(".client-profile-tasks");

  await expect(profileCard).toBeVisible();
  await expect(profileSide).toBeVisible();
  await expect(lawyerPanel).toBeVisible();
  await expect(filesPanel).toBeVisible();
  await expect(tasksPanel).toBeVisible();
  await expect(page.getByTestId("client-task-add-button")).toHaveAttribute("title", "Добавить задачу клиента");

  const profileCardBox = await profileCard.boundingBox();
  const profileSideBox = await profileSide.boundingBox();
  const workspacePanelBox = await page.locator(".workspace__panel--clients").boundingBox();
  expect(profileCardBox).not.toBeNull();
  expect(profileSideBox).not.toBeNull();
  expect(workspacePanelBox).not.toBeNull();
  expect(Math.abs(profileCardBox.y - profileSideBox.y)).toBeLessThanOrEqual(4);
  expect((workspacePanelBox.y + workspacePanelBox.height) - (profileSideBox.y + profileSideBox.height)).toBeLessThanOrEqual(10);

  await page.getByTestId("client-task-add-button").click();
  const taskModal = page.getByTestId("client-task-modal");
  await expect(taskModal).toBeVisible();
  await expect(taskModal.locator("h2").first()).not.toBeEmpty();

  await page.getByTestId("client-task-title-input").fill(taskTitle);
  await page.getByTestId("client-task-date-input").fill(taskDateKey);
  await page.getByTestId("client-task-description-input").fill(taskDescription);
  await page.getByTestId("client-task-save-button").click();

  await expect(taskModal).toBeHidden();
  const createdTaskCard = page.getByTestId("client-task-card").filter({ hasText: taskTitle }).first();
  await expect(createdTaskCard).toContainText(taskTitle);
  await expect(createdTaskCard).toContainText(taskDateLabel);

  await page.locator(".client-profile-view__back").click();
  await expect(page.locator(".clients-page")).toBeVisible();

  await page.locator('[data-tab-button="organizer"]').click();
  await expect(page.locator(".organizer-page")).toBeVisible();
  await expect(page.locator('[data-tab-button="organizer"]')).toHaveClass(/sidebar__item--active/);

  await page.locator(".organizer-calendar__day").filter({ hasText: taskTitle }).first().click();
  await expect(page.locator(".organizer-day-modal")).toBeVisible();
  await expect(page.getByTestId("organizer-day-task-card").filter({ hasText: taskTitle }).first()).toBeVisible();
  await page.locator(".organizer-day-modal__close").click();
  await expect(page.locator(".organizer-day-modal")).toBeHidden();

  await page.locator('[data-tab-button="lawyers"]').click();
  await expect(page.locator(".lawyers-page")).toBeVisible();
  await expect(page.locator('[data-tab-button="lawyers"]')).toHaveClass(/sidebar__item--active/);
  await expect(page.getByTestId("lawyers-invite-button")).toHaveAttribute("title", "Пригласить юриста");

  const lawyersSearchInput = page.getByTestId("lawyers-search-input");
  await expect(lawyersSearchInput).toBeVisible();
  await lawyersSearchInput.fill("artem.zakharov@uraladvokat.ru");
  await expect(lawyersSearchInput).toHaveValue("artem.zakharov@uraladvokat.ru");
  await expect(page.getByTestId("lawyer-card").filter({ hasText: "artem.zakharov@uraladvokat.ru" }).first()).toBeVisible();
  await lawyersSearchInput.fill("");

  const firstLawyerCard = page.getByTestId("lawyer-card").first();
  await expect(firstLawyerCard).toHaveAttribute("aria-haspopup", "dialog");
  await firstLawyerCard.click();

  const lawyerProfileView = page.getByTestId("lawyer-profile-view");
  await expect(lawyerProfileView).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("lawyer-card").first()).toBeVisible();
  await page.goForward();
  await expect(lawyerProfileView).toBeVisible();

  await page.locator(".lawyer-profile-view__back").click();
  await expect(page.getByTestId("lawyer-card").first()).toBeVisible();

  await page.locator(".account-panel-trigger").click();
  const accountModal = page.locator(".account-modal");
  await expect(accountModal).toBeVisible();
  const accountHistoryButton = accountModal.locator(".modal-history-button--account");
  await expect(accountHistoryButton).toBeVisible();
  await accountHistoryButton.click();
  const accountHistoryPanel = page.locator(".account-history-panel");
  await expect(accountHistoryPanel).toBeVisible();
  await expect(accountHistoryPanel.locator(".account-history-panel__title")).toBeVisible();
});
