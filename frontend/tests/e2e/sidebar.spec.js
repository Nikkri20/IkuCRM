const { test, expect } = require("@playwright/test");

const DESKTOP_VIEWPORT = { width: 1440, height: 900 };
const WHITE_TEXT = "rgb(245, 255, 255)";
const NAVIGATION_ITEMS = [
  { tab: "organizer", label: "Органайзер" },
  { tab: "clients", label: "Клиенты" },
  { tab: "lawyers", label: "Юристы" }
];
const ACCOUNT_CASES = [
  {
    name: "Александр Александрович Сверхдлиннаяфамилия",
    role: "Глава",
    expectedName: "Александр Александ...",
    expectedRole: "Глава"
  },
  {
    name: "Александр Александрович Сверхдлиннаяфамилия",
    role: "Региональный юрист",
    expectedName: "Александр Александ...",
    expectedRole: "Региональный юрист"
  },
  {
    name: "ОченьДлинноеИмяБезПробелов",
    role: "Обычный юрист",
    expectedName: "ОченьДлинноеИмяБез...",
    expectedRole: "Юрист"
  }
];

async function loginToDesktopWorkspace(page) {
  await page.setViewportSize(DESKTOP_VIEWPORT);
  await page.goto("/pages/clients.html");
  await expect(page.locator(".sidebar__inner")).toBeVisible();
  await expect(page.locator('[data-tab-button="organizer"]')).toBeVisible({ timeout: 15_000 });
  await page.mouse.move(1200, 500);
}

async function setTheme(page, theme) {
  await page.evaluate((nextTheme) => {
    localStorage.setItem("ikucrm-theme", nextTheme);
    document.documentElement.classList.toggle("theme-dark", nextTheme === "dark");
    document.body.classList.toggle("theme-dark", nextTheme === "dark");
  }, theme);
}

async function setAccount(page, account) {
  await page.evaluate((nextAccount) => {
    const state = window.Alpine?.$data?.(document.body) || document.body._x_dataStack?.[0];
    if (!state) {
      throw new Error("Workspace state is not ready");
    }

    state.account = {
      ...(state.account || {}),
      ...nextAccount,
      avatarUrl: ""
    };
  }, account);
}

test.describe("sidebar regressions", () => {
  test("stays opaque, has no glow, and pushes workspace content when expanded", async ({ page }) => {
    await loginToDesktopWorkspace(page);

    const sidebar = page.locator(".sidebar");
    const sidebarInner = page.locator(".sidebar__inner");
    const workspace = page.locator(".workspace");
    const workspacePanel = page.locator(".workspace__panel");
    const accountTrigger = page.locator(".account-panel-trigger");
    const accountAvatar = page.locator(".account-panel-trigger .account-avatar");

    const collapsedSidebarBox = await sidebarInner.boundingBox();
    const collapsedWorkspacePadding = await workspace.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).paddingLeft)
    );
    const collapsedPanelBox = await workspacePanel.boundingBox();
    expect(collapsedSidebarBox).not.toBeNull();
    expect(collapsedPanelBox).not.toBeNull();

    const shellStyles = await sidebarInner.evaluate((element) => {
      const styles = getComputedStyle(element);
      return {
        opacity: styles.opacity,
        backgroundColor: styles.backgroundColor,
        boxShadow: styles.boxShadow,
        backdropFilter: styles.backdropFilter || styles.webkitBackdropFilter
      };
    });

    expect(shellStyles.opacity).toBe("1");
    expect(shellStyles.backgroundColor).toMatch(/^rgb\(/);
    expect(shellStyles.boxShadow).toBe("none");
    expect(["none", ""].includes(shellStyles.backdropFilter)).toBeTruthy();

    const collapsedAccountBox = await accountTrigger.boundingBox();
    const collapsedAvatarBox = await accountAvatar.boundingBox();
    expect(collapsedAccountBox).not.toBeNull();
    expect(collapsedAvatarBox).not.toBeNull();
    expect(collapsedAvatarBox.width).toBe(48);
    expect(collapsedAvatarBox.height).toBe(48);
    expect(Math.abs(
      (collapsedAvatarBox.x + collapsedAvatarBox.width / 2)
      - (collapsedAccountBox.x + collapsedAccountBox.width / 2)
    )).toBeLessThanOrEqual(1);

    await sidebar.hover();
    await page.waitForTimeout(360);

    const expandedSidebarBox = await sidebarInner.boundingBox();
    const expandedWorkspacePadding = await workspace.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).paddingLeft)
    );
    const expandedPanelBox = await workspacePanel.boundingBox();
    const expandedAvatarBox = await accountAvatar.boundingBox();
    expect(expandedSidebarBox).not.toBeNull();
    expect(expandedPanelBox).not.toBeNull();
    expect(expandedAvatarBox).not.toBeNull();

    expect(expandedSidebarBox.width).toBeGreaterThan(collapsedSidebarBox.width + 120);
    expect(expandedWorkspacePadding).toBeGreaterThan(collapsedWorkspacePadding + 100);
    expect(expandedPanelBox.x).toBeGreaterThan(collapsedPanelBox.x + 100);
    expect(expandedAvatarBox.width).toBe(48);
    expect(expandedAvatarBox.height).toBe(48);
    expect(Math.abs(
      (expandedAvatarBox.x + expandedAvatarBox.width / 2)
      - (collapsedAvatarBox.x + collapsedAvatarBox.width / 2)
    )).toBeLessThanOrEqual(1);
  });

  test("keeps active items white and gives inactive items a filled hover state", async ({ page }) => {
    await loginToDesktopWorkspace(page);

    const organizerItem = page.locator('[data-tab-button="organizer"]');
    const clientsItem = page.locator('[data-tab-button="clients"]');

    for (const navItem of NAVIGATION_ITEMS) {
      const tabButton = page.locator(`[data-tab-button="${navItem.tab}"]`);
      await expect(tabButton).toHaveAttribute("aria-label", navItem.label);
      await expect(tabButton).toHaveAttribute("title", navItem.label);
    }

    await organizerItem.click();
    await expect(organizerItem).toHaveClass(/sidebar__item--active/);

    await page.locator(".sidebar").hover();
    for (const navItem of NAVIGATION_ITEMS) {
      const tabButton = page.locator(`[data-tab-button="${navItem.tab}"]`);
      await expect(tabButton.locator(".sidebar__label")).toHaveText(navItem.label);
      await expect(tabButton.locator(".sidebar__label")).toBeVisible();
    }

    await organizerItem.hover();
    await expect(organizerItem.locator(".sidebar__label")).toHaveCSS("color", WHITE_TEXT);

    const activeBeforeOpacity = await organizerItem.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element, "::before").opacity)
    );
    expect(activeBeforeOpacity).toBeGreaterThanOrEqual(0.99);

    await clientsItem.hover();
    await page.waitForTimeout(360);
    const inactiveHoverStyles = await clientsItem.evaluate((element) => {
      const styles = getComputedStyle(element, "::before");
      return {
        opacity: Number.parseFloat(styles.opacity),
        transform: styles.transform
      };
    });
    expect(inactiveHoverStyles.opacity).toBeGreaterThan(0.9);
    expect(inactiveHoverStyles.transform).not.toBe("none");
    await expect(clientsItem.locator(".sidebar__label")).not.toHaveCSS("color", WHITE_TEXT);

    await setTheme(page, "dark");
    const inactiveIconFilter = await clientsItem.locator(".sidebar__icon").evaluate((element) =>
      getComputedStyle(element).filter
    );
    expect(inactiveIconFilter).not.toBe("none");

    const accountTrigger = page.locator(".account-panel-trigger");
    await accountTrigger.hover();
    await page.waitForTimeout(360);

    const accountHoverOpacity = await accountTrigger.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element, "::before").opacity)
    );
    expect(accountHoverOpacity).toBeGreaterThan(0.9);
    await expect(accountTrigger).not.toHaveClass(/sidebar__item--active/);
  });

  test("keeps long account names and all account roles inside the expanded sidebar", async ({ page }) => {
    await loginToDesktopWorkspace(page);

    const sidebar = page.locator(".sidebar");
    const sidebarInner = page.locator(".sidebar__inner");
    const accountName = page.locator(".account-panel-meta strong");
    const accountRole = page.locator(".account-panel-meta span");

    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);

      for (const accountCase of ACCOUNT_CASES) {
        await setAccount(page, accountCase);
        await sidebar.hover();
        await expect(accountName).toHaveText(accountCase.expectedName);
        await expect(accountName).toHaveAttribute("title", accountCase.name);
        await expect(accountRole).toHaveText(accountCase.expectedRole);

        const accountMetrics = await page.evaluate(() => {
          const sidebarBox = document.querySelector(".sidebar__inner").getBoundingClientRect();
          const metaBox = document.querySelector(".account-panel-meta").getBoundingClientRect();
          const nameBox = document.querySelector(".account-panel-meta strong").getBoundingClientRect();
          const roleBox = document.querySelector(".account-panel-meta span").getBoundingClientRect();

          return {
            metaFits: metaBox.right <= sidebarBox.right,
            nameFits: nameBox.right <= sidebarBox.right,
            roleFits: roleBox.right <= sidebarBox.right
          };
        });

        expect(accountMetrics).toEqual({
          metaFits: true,
          nameFits: true,
          roleFits: true
        });

        await expect(sidebarInner).toBeVisible();
      }
    }
  });
});
