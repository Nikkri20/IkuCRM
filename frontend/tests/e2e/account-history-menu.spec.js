const { test, expect } = require("@playwright/test");
const { completeMockLogin } = require("./helpers/workspace");

async function waitForWorkspaceReady(page) {
  await expect(page.locator(".organizer-page")).toBeVisible({ timeout: 15_000 });
}

async function openAccountHistory(page) {
  await waitForWorkspaceReady(page);
  await page.locator(".account-panel-trigger").click();

  const modal = page.locator(".account-modal");
  await expect(modal).toBeVisible();

  const historyButton = modal.locator(".modal-history-button--account");
  await historyButton.click();

  const panel = page.locator(".account-history-panel");
  await expect(panel).toBeVisible();
  await page.waitForTimeout(320);

  return { historyButton, modal, panel };
}

async function expectNoVisibleHistoryEmptyState(page, samples = 8) {
  for (let index = 0; index < samples; index += 1) {
    await expect(page.locator(".activity-history-modal__empty:visible")).toHaveCount(0);
    await page.waitForTimeout(50);
  }
}

const SUPPORTED_ACTIVITY_LABELS = [
  ["client_assigned", "Назначение клиента"],
  ["client_unassigned", "Снятие клиента"],
  ["lawyer_account_issued", "Выдача аккаунта"],
  ["lawyer_created", "Добавление юриста"],
  ["lawyer_deleted", "Удаление юриста"],
  ["lawyer_region_added", "Добавление региона"],
  ["lawyer_region_removed", "Удаление региона"],
  ["lawyer_regional_enabled", "Выдача прав"],
  ["lawyer_regional_disabled", "Снятие прав"],
  ["manager_assigned", "Назначение куратора"],
  ["manager_removed", "Снятие куратора"],
  ["subordinate_added", "Добавление в команду"],
  ["subordinate_removed", "Снятие с команды"],
  ["task_completed", "Завершение задачи"],
  ["task_created", "Добавление задачи"],
  ["task_deleted", "Удаление задачи"],
  ["task_updated", "Изменение задачи"]
];

test("account history menu opens as a stable side panel", async ({ page }) => {
  await completeMockLogin(page);
  const { historyButton, modal, panel } = await openAccountHistory(page);

  await expect(historyButton).toHaveClass(/modal-history-button--active/);
  await expect(historyButton).toHaveAttribute("aria-pressed", "true");
  await expect(panel.locator(".account-history-panel__title")).toHaveText("История действий");
  await expect(panel.locator(".account-history-panel__header")).toHaveCSS("border-bottom-width", "0px");
  await expect(panel.locator(".account-history-panel__header")).toHaveCSS("text-align", "center");

  const accountTitleStyles = await modal.locator(".account-modal__eyebrow").evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      fontSize: computed.fontSize,
      fontWeight: computed.fontWeight,
      letterSpacing: computed.letterSpacing,
      textTransform: computed.textTransform
    };
  });
  const historyTitleStyles = await panel.locator(".account-history-panel__title").evaluate((element) => {
    const computed = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    const parentBox = element.parentElement.getBoundingClientRect();
    return {
      fontSize: computed.fontSize,
      fontWeight: computed.fontWeight,
      letterSpacing: computed.letterSpacing,
      textAlign: computed.textAlign,
      textTransform: computed.textTransform,
      centerOffset: Math.abs((box.left + box.width / 2) - (parentBox.left + parentBox.width / 2))
    };
  });

  expect(historyTitleStyles.fontSize).toBe(accountTitleStyles.fontSize);
  expect(historyTitleStyles.fontWeight).toBe(accountTitleStyles.fontWeight);
  expect(historyTitleStyles.letterSpacing).toBe(accountTitleStyles.letterSpacing);
  expect(historyTitleStyles.textTransform).toBe(accountTitleStyles.textTransform);
  expect(historyTitleStyles.textAlign).toBe("center");
  expect(historyTitleStyles.centerOffset).toBeLessThanOrEqual(1);

  const modalBox = await modal.boundingBox();
  const panelBox = await panel.boundingBox();
  expect(panelBox.height).toBeCloseTo(modalBox.height, 1);
  expect(panelBox.width).toBeLessThanOrEqual(modalBox.width + 1);

  const content = panel.locator(".account-history-panel__content");
  await expect(content).toHaveCSS("overflow-y", "scroll");
  await expect(content).toHaveCSS("scrollbar-gutter", /stable/);
});

test("account history menu groups neutral actions by date", async ({ page }) => {
  await completeMockLogin(page);
  const { panel } = await openAccountHistory(page);

  const dateGroups = panel.locator(".activity-history-date-group");
  await expect(dateGroups.first()).toBeVisible();
  await expect(dateGroups.first().locator(".activity-history-date-group__label")).toHaveText(/\d{1,2}\s+[а-яё]+\s+20\d{2}/i);

  const firstEntry = dateGroups.first().locator(".activity-history-entry").first();
  await expect(firstEntry.locator(".activity-history-entry__time span")).toHaveText(/\d{2}:\d{2}/);
  await expect(firstEntry.locator(".activity-history-entry__summary strong")).toHaveText(/задачи|клиента|юриста|региона|аккаунта|прав|команду/i);
  await expect(firstEntry.locator(".activity-history-entry__summary strong")).not.toHaveText(/удалил|добавил|изменил|назначил|снял|выдал|завершил/i);
  await expect(panel).not.toContainText("Александр");
  await expect(panel.locator(".account-history-panel__subtitle")).toHaveCount(0);

  await panel.locator(".activity-history-entry__summary").evaluateAll((summaries) => {
    summaries.forEach((summary) => summary.click());
  });
  const taskDescriptions = await panel.locator(".activity-history-entry").evaluateAll((entries) =>
    entries
      .map((entry) => entry.querySelector(".activity-history-entry__body")?.textContent?.trim() || "")
      .filter((text) => /задач/i.test(text))
  );

  expect(taskDescriptions.length).toBeGreaterThan(0);
  expect(taskDescriptions.join(" ")).toMatch(/Задача «.+». Клиент:/i);
  expect(taskDescriptions.join(" ")).not.toMatch(/обновил|удалил|завершил|добавил|поставил|закрыта/i);
});

test("account history menu renders every supported activity kind with a neutral label", async ({ page }) => {
  await completeMockLogin(page);
  await waitForWorkspaceReady(page);
  await page.evaluate((supportedActivityLabels) => {
    const workspaceRoot = document.querySelector('[x-data="workspacePage()"]');
    const workspaceState = workspaceRoot?._x_dataStack?.[0];
    const actorName = workspaceState?.account?.name || "Александр";
    const actorRole = workspaceState?.account?.role || "Глава";

    workspaceState.activityLog = supportedActivityLabels.map(([kind], index) => ({
      id: `activity-supported-kind-${kind}`,
      kind,
      summary: `RAW_KIND_${kind}`,
      details: `RAW_DETAILS_${kind}`,
      actorName,
      actorRole,
      createdAt: `2026-04-05T12:${String(index).padStart(2, "0")}:00.000Z`,
      relatedLawyerIds: [],
      targetLawyerId: "",
      targetClientId: ""
    }));
  }, SUPPORTED_ACTIVITY_LABELS);

  const { panel } = await openAccountHistory(page);
  const renderedLabels = await panel.locator(".activity-history-entry__summary strong").allTextContents();

  expect(renderedLabels).toHaveLength(SUPPORTED_ACTIVITY_LABELS.length);
  expect(renderedLabels.some((label) => /^RAW_KIND_/.test(label))).toBe(false);
  for (const [, label] of SUPPORTED_ACTIVITY_LABELS) {
    expect(renderedLabels).toContain(label);
  }
});

test("account history menu keeps entry width when details expand", async ({ page }) => {
  await completeMockLogin(page);
  const { panel } = await openAccountHistory(page);

  const content = panel.locator(".account-history-panel__content");
  const beforeLayout = await content.evaluate((element) => ({
    clientWidth: element.clientWidth,
    firstEntryWidth: element.querySelector(".activity-history-entry")?.getBoundingClientRect().width || 0
  }));

  await panel.locator(".activity-history-entry__summary").evaluateAll((summaries) => {
    summaries.forEach((summary) => summary.click());
  });

  const afterLayout = await content.evaluate((element) => {
    const entries = [...element.querySelectorAll(".activity-history-entry")];
    return {
      clientWidth: element.clientWidth,
      firstEntryWidth: entries[0]?.getBoundingClientRect().width || 0,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      openedCount: element.querySelectorAll(".activity-history-entry__details[open]").length,
      entryFlexShrink: entries.map((entry) => getComputedStyle(entry).flexShrink)
    };
  });

  expect(afterLayout.openedCount).toBeGreaterThan(1);
  expect(afterLayout.scrollHeight).toBeGreaterThan(afterLayout.clientHeight);
  expect(afterLayout.clientWidth).toBe(beforeLayout.clientWidth);
  expect(afterLayout.firstEntryWidth).toBeCloseTo(beforeLayout.firstEntryWidth, 1);
  expect(afterLayout.entryFlexShrink.every((value) => value === "0")).toBe(true);
});

test("account history menu closes without leaving glowing focus borders", async ({ page }) => {
  await completeMockLogin(page);
  const { historyButton, panel } = await openAccountHistory(page);

  await historyButton.click();
  await expectNoVisibleHistoryEmptyState(page);
  await expect(panel).toBeHidden();
  await expect(historyButton).not.toHaveClass(/modal-history-button--active/);
  await expect(historyButton).toHaveAttribute("aria-pressed", "false");

  const styles = await historyButton.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      borderColor: computed.borderColor,
      boxShadow: computed.boxShadow,
      outlineStyle: computed.outlineStyle
    };
  });

  expect(styles.boxShadow).toBe("none");
  expect(styles.outlineStyle).toBe("none");
  expect(styles.borderColor).not.toBe("rgb(15, 177, 188)");
});

test("account history menu closes with Escape without closing account", async ({ page }) => {
  await completeMockLogin(page);
  const { historyButton, modal, panel } = await openAccountHistory(page);

  await page.keyboard.press("Escape");

  await expectNoVisibleHistoryEmptyState(page);
  await expect(panel).toBeHidden();
  await expect(modal).toBeVisible();
  await expect(historyButton).not.toHaveClass(/modal-history-button--active/);
  await expect(historyButton).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".activity-history-modal")).toBeHidden();
});

test("account history menu does not flash the legacy modal when account closes", async ({ page }) => {
  await completeMockLogin(page);
  const { modal, panel } = await openAccountHistory(page);

  await modal.locator(".account-modal__close").click();

  for (let index = 0; index < 10; index += 1) {
    const visibleLayers = await page.evaluate(() => ({
      account: Boolean(document.querySelector(".account-modal")?.checkVisibility?.() || false),
      accountHistory: Boolean(document.querySelector(".account-history-panel")?.checkVisibility?.() || false),
      legacyHistory: Boolean(document.querySelector(".activity-history-modal")?.checkVisibility?.() || false),
      emptyState: Boolean(document.querySelector(".activity-history-modal__empty")?.checkVisibility?.() || false)
    }));

    expect(visibleLayers.account && !visibleLayers.accountHistory).toBe(false);
    expect(visibleLayers.legacyHistory).toBe(false);
    expect(visibleLayers.emptyState).toBe(false);
    await expect(page.locator(".activity-history-modal")).toBeHidden();
    await expect(page.locator(".activity-history-modal__empty:visible")).toHaveCount(0);
    await page.waitForTimeout(50);
  }

  await expect(panel).toBeHidden();
  await expect(modal).toBeHidden();
});

test("account history menu stays closed after account is reopened", async ({ page }) => {
  await completeMockLogin(page);
  const { modal, panel } = await openAccountHistory(page);

  await modal.locator(".account-modal__close").click();
  await expect(panel).toBeHidden();
  await expect(modal).toBeHidden();

  await page.locator(".account-panel-trigger").click();
  const reopenedModal = page.locator(".account-modal");
  const reopenedHistoryButton = reopenedModal.locator(".modal-history-button--account");

  await expect(reopenedModal).toBeVisible();
  await expect(page.locator(".account-history-panel")).toBeHidden();
  await expect(reopenedHistoryButton).not.toHaveClass(/modal-history-button--active/);
  await expect(reopenedHistoryButton).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".activity-history-modal")).toBeHidden();
});
