const { test, expect } = require("@playwright/test");
const { completeMockLogin } = require("./helpers/workspace");

async function waitForWorkspaceReady(page) {
  // Wait for Alpine to finish initializing (organizer-page is rendered by Alpine)
  await expect(page.locator(".organizer-page")).toBeVisible({ timeout: 15_000 });
}

async function openAccountModal(page) {
  await waitForWorkspaceReady(page);
  await page.locator(".account-panel-trigger").click();
  const modal = page.locator(".account-modal");
  await expect(modal).toBeVisible();
  return modal;
}

async function closeAccountModal(page) {
  await page.locator(".account-modal .account-modal__close").click();
  await expect(page.locator(".account-modal")).toBeHidden();
}

// ── Structure & data ────────────────────────────────────────────────────────

test("account modal opens and displays correct user data", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  await expect(modal.locator(".account-modal__eyebrow")).toBeVisible();
  await expect(modal.locator(".account-modal__eyebrow")).toHaveText("Аккаунт");

  await expect(modal.locator(".account-modal__close")).toBeVisible();
  await expect(modal.locator(".modal-history-button--account")).toBeVisible();

  const fields = modal.locator(".account-modal__fields .account-readonly");
  await expect(fields).toHaveCount(3);
  await expect(fields.nth(0)).toHaveText("Александр Сергеевич Орлов");
  await expect(fields.nth(1)).toHaveText("alex32424@mail.ru");
  await expect(fields.nth(2)).toHaveText("Глава");

  await expect(modal.locator(".accent-picker__grid")).toBeVisible();
  await expect(modal.locator(".ui-switch__control")).toBeVisible();
  await expect(modal.getByRole("button", { name: "Сохранить" })).toBeVisible();
  await expect(modal.getByRole("button", { name: "Выйти из аккаунта" })).toBeVisible();
});

test("field labels Имя, Email, Должность are present and bold", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  const labels = modal.locator(".account-modal__fields .form-field span:first-child");
  await expect(labels).toHaveCount(3);
  await expect(labels.nth(0)).toHaveText("Имя");
  await expect(labels.nth(1)).toHaveText("Email");
  await expect(labels.nth(2)).toHaveText("Должность");

  const fontWeights = await labels.evaluateAll((els) =>
    els.map((el) => getComputedStyle(el).fontWeight)
  );
  for (const weight of fontWeights) {
    expect(["700", "800", "900", "bold"]).toContain(weight);
  }
});

// ── Open / close ────────────────────────────────────────────────────────────

test("account modal closes with close button", async ({ page }) => {
  await completeMockLogin(page);
  await openAccountModal(page);
  await closeAccountModal(page);
  await expect(page.locator(".account-modal")).toBeHidden();
});

test("account modal closes with Escape key", async ({ page }) => {
  await completeMockLogin(page);
  await openAccountModal(page);
  await page.keyboard.press("Escape");
  await expect(page.locator(".account-modal")).toBeHidden();
});

test("account modal can be reopened after closing", async ({ page }) => {
  await completeMockLogin(page);
  await openAccountModal(page);
  await closeAccountModal(page);
  await openAccountModal(page);
  await expect(page.locator(".account-modal")).toBeVisible();
});

// ── History button ──────────────────────────────────────────────────────────

test("history button opens side panel and highlights with brand color", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);
  const historyBtn = modal.locator(".modal-history-button--account");

  await historyBtn.click();

  const panel = page.locator(".account-history-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".account-history-panel__title")).toBeVisible();
  await page.waitForTimeout(320);
  const motionStyles = await panel.evaluate((element) => {
    element.classList.remove(
      "account-history-panel-transition",
      "account-history-panel-transition--enter",
      "account-history-panel-transition--leave",
      "account-history-panel-transition-start",
      "account-history-panel-transition-end"
    );

    element.classList.add("account-history-panel-transition-start");
    const startStyles = getComputedStyle(element);
    const start = {
      opacity: startStyles.opacity,
      transform: startStyles.transform,
      transformOrigin: startStyles.transformOrigin,
      willChange: startStyles.willChange
    };

    element.classList.remove("account-history-panel-transition-start");
    element.getBoundingClientRect();
    element.classList.add("account-history-panel-transition-end");
    const endStyles = getComputedStyle(element);
    const end = {
      opacity: endStyles.opacity,
      transform: endStyles.transform
    };

    element.classList.remove("account-history-panel-transition-end");
    return { start, end };
  });
  expect(motionStyles.start.opacity).toBe("0");
  expect(motionStyles.end.opacity).toBe("1");
  expect(motionStyles.start.transform).not.toBe(motionStyles.end.transform);
  expect(motionStyles.start.transformOrigin).toContain("0px");
  expect(motionStyles.start.willChange).toContain("opacity");
  expect(motionStyles.start.willChange).toContain("transform");
  await expect(historyBtn).toHaveClass(/modal-history-button--active/);
  await expect(historyBtn).toHaveAttribute("aria-pressed", "true");
});

test("account history shows compact actions and opens details on demand", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  await modal.locator(".modal-history-button--account").click();

  const panel = page.locator(".account-history-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".account-history-panel__title")).toHaveText("История действий");
  await expect(panel.locator(".account-history-panel__eyebrow")).toHaveCount(0);
  await expect(panel.locator(".account-history-panel__subtitle")).toHaveCount(0);
  await page.waitForTimeout(320);

  const modalBox = await modal.boundingBox();
  const panelBox = await panel.boundingBox();
  expect(panelBox.height).toBeCloseTo(modalBox.height, 1);
  expect(panelBox.width).toBeLessThanOrEqual(modalBox.width + 1);
  await expect(panel.locator(".account-history-panel__header")).toHaveCSS("border-bottom-width", "0px");
  await expect(panel.locator(".account-history-panel__content")).toHaveCSS("overflow-y", "scroll");
  await expect(panel.locator(".account-history-panel__content")).toHaveCSS("scrollbar-gutter", /stable/);
  await expect(panel.locator(".activity-history-date-group__label").first()).toHaveText(/\d{1,2}\s+[а-яё]+\s+20\d{2}/i);

  const firstEntry = panel.locator(".activity-history-entry").first();
  await expect(firstEntry.locator(".activity-history-entry__time span")).toHaveText(/\d{2}:\d{2}/);
  await expect(firstEntry.locator(".activity-history-entry__summary strong")).toHaveText(/задачи|клиента|юриста|региона|аккаунта|прав|команду/i);
  await expect(firstEntry.locator(".activity-history-entry__summary strong")).not.toHaveText(/удалил|добавил|изменил|назначил|снял|выдал|завершил/i);
  await expect(firstEntry).not.toContainText("Александр");
  await expect(firstEntry.locator(".activity-history-entry__body")).toBeHidden();

  await firstEntry.locator(".activity-history-entry__summary").click();
  await expect(firstEntry.locator(".activity-history-entry__body")).toBeVisible();
  await expect(firstEntry.locator(".activity-history-entry__body p")).not.toHaveText("");
});

test("expanded account history entries keep their height and scroll inside panel", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  await modal.locator(".modal-history-button--account").click();
  const panel = page.locator(".account-history-panel");
  const content = panel.locator(".account-history-panel__content");
  await expect(panel).toBeVisible();

  await panel.locator(".activity-history-entry__summary").evaluateAll((summaries) => {
    summaries.forEach((summary) => summary.click());
  });

  const layout = await content.evaluate((element) => {
    const entries = [...element.querySelectorAll(".activity-history-entry")];
    return {
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      entryFlexShrink: entries.map((entry) => getComputedStyle(entry).flexShrink),
      openedEntryHeights: entries.map((entry) => entry.getBoundingClientRect().height),
      openedDetailsCount: element.querySelectorAll(".activity-history-entry__details[open]").length
    };
  });

  expect(layout.openedDetailsCount).toBeGreaterThan(1);
  expect(layout.scrollHeight).toBeGreaterThan(layout.clientHeight);
  expect(layout.entryFlexShrink.every((value) => value === "0")).toBe(true);
  expect(layout.openedEntryHeights.every((height) => height > 72)).toBe(true);
});

test("history button closes side panel when clicked again", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);
  const historyBtn = modal.locator(".modal-history-button--account");

  await historyBtn.click();
  await expect(page.locator(".account-history-panel")).toBeVisible();

  await historyBtn.click();
  await expect(page.locator(".account-history-panel")).toBeHidden();
  await expect(historyBtn).not.toHaveClass(/modal-history-button--active/);
  await expect(historyBtn).toBeFocused();

  const inactiveHistoryStyles = await historyBtn.evaluate((element) => {
    const styles = getComputedStyle(element);
    return {
      borderColor: styles.borderColor,
      boxShadow: styles.boxShadow,
      outlineStyle: styles.outlineStyle
    };
  });

  expect(inactiveHistoryStyles.boxShadow).toBe("none");
  expect(inactiveHistoryStyles.outlineStyle).toBe("none");
  expect(inactiveHistoryStyles.borderColor).not.toBe("rgb(15, 177, 188)");
});

test("account close and history buttons do not show glowing borders on focus", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);
  const closeBtn = modal.locator(".account-modal__close");
  const historyBtn = modal.locator(".modal-history-button--account");

  for (const button of [closeBtn, historyBtn]) {
    await button.focus();
    const focusedStyles = await button.evaluate((element) => {
      const styles = getComputedStyle(element);
      return {
        borderColor: styles.borderColor,
        boxShadow: styles.boxShadow,
        outlineStyle: styles.outlineStyle
      };
    });

    expect(focusedStyles.boxShadow).toBe("none");
    expect(focusedStyles.outlineStyle).toBe("none");
    expect(focusedStyles.borderColor).not.toBe("rgb(15, 177, 188)");
  }
});

// ── Theme toggle ────────────────────────────────────────────────────────────

test("theme toggle switches between light and dark mode", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  const htmlEl = page.locator("html");
  const initialIsDark = await htmlEl.evaluate((el) => el.classList.contains("theme-dark"));

  await modal.locator(".ui-switch__control").click();

  const toggledIsDark = await htmlEl.evaluate((el) => el.classList.contains("theme-dark"));
  expect(toggledIsDark).toBe(!initialIsDark);
});

test("closing without saving reverts theme change", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  const htmlEl = page.locator("html");
  const initialIsDark = await htmlEl.evaluate((el) => el.classList.contains("theme-dark"));

  await modal.locator(".ui-switch__control").click();
  const toggledIsDark = await htmlEl.evaluate((el) => el.classList.contains("theme-dark"));
  expect(toggledIsDark).toBe(!initialIsDark);

  await closeAccountModal(page);

  const restoredIsDark = await htmlEl.evaluate((el) => el.classList.contains("theme-dark"));
  expect(restoredIsDark).toBe(initialIsDark);
});

test("saving persists theme preference to localStorage", async ({ page }) => {
  await completeMockLogin(page);

  const initialTheme = await page.evaluate(() => localStorage.getItem("ikucrm-theme") || "light");

  const modal = await openAccountModal(page);
  await modal.locator(".ui-switch__control").click();
  await modal.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.locator(".account-modal")).toBeHidden();

  const savedTheme = await page.evaluate(() => localStorage.getItem("ikucrm-theme"));
  expect(savedTheme).toBe(initialTheme === "dark" ? "light" : "dark");
});

test("saved theme is applied after page reload", async ({ page }) => {
  await completeMockLogin(page);

  const initialTheme = await page.evaluate(() => localStorage.getItem("ikucrm-theme") || "light");
  const modal = await openAccountModal(page);
  await modal.locator(".ui-switch__control").click();
  await modal.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.locator(".account-modal")).toBeHidden();

  await page.reload();
  await waitForWorkspaceReady(page);

  const expectedTheme = initialTheme === "dark" ? "light" : "dark";
  const htmlIsDark = await page.locator("html").evaluate((el) => el.classList.contains("theme-dark"));
  expect(htmlIsDark).toBe(expectedTheme === "dark");
});

// ── Accent picker ───────────────────────────────────────────────────────────

test("accent picker swatches are visible", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  const swatches = modal.locator(".accent-picker__swatch");
  await expect(swatches.first()).toBeVisible();
  const count = await swatches.count();
  expect(count).toBeGreaterThan(0);
});

test("clicking an accent swatch marks it as active", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  const swatches = modal.locator(".accent-picker__swatch");
  const count = await swatches.count();

  const activeIndex = await swatches.evaluateAll((els) =>
    els.findIndex((el) => el.classList.contains("accent-picker__swatch--active"))
  );
  const nextIndex = (activeIndex + 1) % count;

  await swatches.nth(nextIndex).click();
  await expect(swatches.nth(nextIndex)).toHaveClass(/accent-picker__swatch--active/);
});

test("closing without saving reverts active swatch to original", async ({ page }) => {
  await completeMockLogin(page);

  const modal = await openAccountModal(page);
  const swatches = modal.locator(".accent-picker__swatch");
  const count = await swatches.count();

  const originalActiveIndex = await swatches.evaluateAll((els) =>
    els.findIndex((el) => el.classList.contains("accent-picker__swatch--active"))
  );
  const nextIndex = (originalActiveIndex + 1) % count;
  await swatches.nth(nextIndex).click();
  await expect(swatches.nth(nextIndex)).toHaveClass(/accent-picker__swatch--active/);

  await closeAccountModal(page);
  await openAccountModal(page);

  const restoredActiveIndex = await swatches.evaluateAll((els) =>
    els.findIndex((el) => el.classList.contains("accent-picker__swatch--active"))
  );
  expect(restoredActiveIndex).toBe(originalActiveIndex);
});

test("saving persists accent preference to localStorage", async ({ page }) => {
  await completeMockLogin(page);

  const modal = await openAccountModal(page);
  const swatches = modal.locator(".accent-picker__swatch");
  const count = await swatches.count();

  const activeIndex = await swatches.evaluateAll((els) =>
    els.findIndex((el) => el.classList.contains("accent-picker__swatch--active"))
  );
  const nextIndex = (activeIndex + 1) % count;
  const nextAccentValue = await swatches.nth(nextIndex).getAttribute("aria-label");

  await swatches.nth(nextIndex).click();
  await modal.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.locator(".account-modal")).toBeHidden();

  const savedAccent = await page.evaluate(() => localStorage.getItem("ikucrm-accent"));
  expect(savedAccent).toBeTruthy();
  expect(nextAccentValue).toBeTruthy();
});

// ── Avatar ──────────────────────────────────────────────────────────────────

test("avatar file input exists and accepts images", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  const fileInput = modal.locator(".account-avatar-upload input[type='file']");
  await expect(fileInput).toHaveCount(1);
  const accept = await fileInput.getAttribute("accept");
  expect(accept).toBe("image/*");
});

test("avatar clear button is visible when avatar is set", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  const clearButton = modal.locator(".account-avatar-clear");
  await expect(clearButton).toBeVisible();
});

// ── Save button ─────────────────────────────────────────────────────────────

test("save button closes the modal", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  await modal.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.locator(".account-modal")).toBeHidden();
});

// ── Logout ───────────────────────────────────────────────────────────────────

test("logout button navigates to login page", async ({ page }) => {
  await completeMockLogin(page);
  const modal = await openAccountModal(page);

  await modal.getByRole("button", { name: "Выйти из аккаунта" }).click();
  await page.waitForURL(/index\.html(?:#.*)?$/);
  await expect(page.locator(".auth-form")).toBeVisible();
});
