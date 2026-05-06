const { test, expect } = require("@playwright/test");
const { completeMockLogin, goToClientsTab, openFirstClientProfile } = require("./helpers/workspace");

test("clients list filters and client profile panels stay usable", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  const searchInput = page.getByTestId("clients-search-input");
  await searchInput.fill("Попова");
  await expect(page.locator(".clients-row")).toHaveCount(1);
  await expect(page.locator(".clients-row").first()).toContainText("Попова");
  await searchInput.fill("");

  const regionTrigger = page.getByTestId("clients-region-trigger").first();
  await regionTrigger.click();
  const regionOptions = page.getByTestId("clients-region-option");
  await expect(regionOptions.first()).toBeVisible();
  await regionOptions.nth(1).click();
  expect(await page.locator(".clients-row").count()).toBeGreaterThan(0);

  await openFirstClientProfile(page);

  await expect(page.locator(".client-profile-files")).toBeVisible();
  await expect(page.locator(".client-profile-tasks")).toBeVisible();
  await expect(page.getByTestId("client-profile-lawyer-trigger")).toBeVisible();

  await page.getByTestId("client-profile-lawyer-trigger").click();
  await expect(page.getByTestId("client-profile-lawyer-menu")).toBeVisible();
  await page.getByTestId("client-profile-lawyer-option").first().click();
  await expect(page.getByTestId("client-profile-lawyer-menu")).toBeHidden();

  await page.locator(".client-profile-view__back").click();
  await expect(page.locator(".clients-page")).toBeVisible();
});

test("clients list keeps map above the table inside the workspace", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);
  await page.mouse.move(1180, 40);
  await page.waitForTimeout(350);

  const layout = await page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element?.getBoundingClientRect();
      return box
        ? { x: box.x, y: box.y, width: box.width, height: box.height }
        : null;
    };

    return {
      page: readBox(".clients-page"),
      panel: readBox(".workspace__panel--clients"),
      map: readBox(".clients-map-card"),
      data: readBox(".clients-data-block"),
      table: readBox(".clients-table"),
      rowCount: document.querySelectorAll(".clients-row").length,
      panelClientHeight: document.querySelector(".workspace__panel--clients")?.clientHeight || 0,
      panelScrollHeight: document.querySelector(".workspace__panel--clients")?.scrollHeight || 0,
      panelOverflowY: getComputedStyle(document.querySelector(".workspace__panel--clients")).overflowY
    };
  });

  expect(layout.page).not.toBeNull();
  expect(layout.panel).not.toBeNull();
  expect(layout.map).not.toBeNull();
  expect(layout.data).not.toBeNull();
  expect(layout.table).not.toBeNull();

  expect(layout.map.x).toBeGreaterThanOrEqual(layout.page.x - 1);
  expect(layout.map.x + layout.map.width).toBeLessThanOrEqual(layout.page.x + layout.page.width + 1);
  expect(layout.data.x).toBeGreaterThanOrEqual(layout.page.x - 1);
  expect(layout.data.x + layout.data.width).toBeLessThanOrEqual(layout.page.x + layout.page.width + 1);
  expect(layout.data.y).toBeGreaterThanOrEqual(layout.map.y + layout.map.height + 12);
  expect(layout.table.y).toBeGreaterThan(layout.data.y);
  expect(layout.map.height).toBeGreaterThanOrEqual(360);
  expect(layout.rowCount).toBe(6);
  expect(layout.table.height).toBeGreaterThan(480);
  expect(layout.table.height).toBeLessThan(590);
  expect(layout.panelScrollHeight).toBeGreaterThan(layout.panelClientHeight);
  expect(layout.panelOverflowY).toMatch(/auto|scroll/);
});

test("client profile keeps a one-screen CRM layout", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);
  await openFirstClientProfile(page);

  await page.getByTestId("client-profile-back-button").hover();
  const hoverBackStyle = await page.getByTestId("client-profile-back-button").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      boxShadow: style.boxShadow,
      transform: style.transform
    };
  });
  await page.getByTestId("client-profile-edit-button").hover();
  const hoverEditStyle = await page.getByTestId("client-profile-edit-button").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      boxShadow: style.boxShadow,
      transform: style.transform
    };
  });

  await page.mouse.down();
  const activeBackStyle = await page.getByTestId("client-profile-back-button").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      boxShadow: style.boxShadow,
      transform: style.transform
    };
  });
  await page.mouse.move(420, 140);
  await page.mouse.up();

  const layout = await page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element?.getBoundingClientRect();
      return box
        ? { x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height }
        : null;
    };
    const panel = document.querySelector(".workspace__panel--clients");
    const heading = document.querySelector(".clients-page__heading");
    const title = document.querySelector(".client-profile-view__topbar h1");
    const titleStyle = title ? getComputedStyle(title) : null;
    const taskBody = document.querySelector(".client-profile-tasks__body");
    const firstTaskCard = document.querySelector(".client-task-card");
    const taskBodyStyle = taskBody ? getComputedStyle(taskBody) : null;
    return {
      panel: readBox(".workspace__panel--clients"),
      view: readBox(".client-profile-view"),
      topbar: readBox(".client-profile-view__topbar"),
      grid: readBox(".client-profile-view__grid"),
      mainColumn: readBox(".client-profile-main-column"),
      card: readBox(".client-profile-card"),
      side: readBox(".client-profile-side"),
      files: readBox(".client-profile-files"),
      tasks: readBox(".client-profile-tasks"),
      lawyer: readBox(".client-profile-field--lawyer"),
      fields: readBox(".client-profile-card__fields"),
      back: readBox(".client-profile-view__back"),
      headingDisplay: heading ? getComputedStyle(heading).display : null,
      panelOverflowY: panel ? getComputedStyle(panel).overflowY : null,
      panelClientHeight: panel?.clientHeight || 0,
      panelScrollHeight: panel?.scrollHeight || 0,
      titleText: title?.textContent?.trim() || "",
      titleFontSize: titleStyle ? Number.parseFloat(titleStyle.fontSize) : 0,
      titleLetterSpacing: titleStyle?.letterSpacing || "",
      taskBodyClientHeight: taskBody?.clientHeight || 0,
      taskBodyOverflowY: taskBodyStyle?.overflowY || "",
      firstTaskCardHeight: firstTaskCard?.getBoundingClientRect().height || 0
    };
  });

  const readonlyStyle = await page.getByTestId("client-profile-readonly-city").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      borderWidth: style.borderWidth,
      minHeight: style.minHeight
    };
  });
  const statusStyle = await page.locator(".client-profile-status").first().evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      borderRadius: style.borderRadius,
      color: style.color,
      paddingLeft: style.paddingLeft
    };
  });

  expect(layout.panel).not.toBeNull();
  expect(layout.view).not.toBeNull();
  expect(layout.topbar).not.toBeNull();
  expect(layout.grid).not.toBeNull();
  expect(layout.mainColumn).not.toBeNull();
  expect(layout.card).not.toBeNull();
  expect(layout.side).not.toBeNull();
  expect(layout.files).not.toBeNull();
  expect(layout.tasks).not.toBeNull();
  expect(layout.lawyer).not.toBeNull();
  expect(layout.fields).not.toBeNull();
  expect(layout.back).not.toBeNull();

  expect(layout.headingDisplay).toBe("none");
  expect(layout.titleText).toBe("Профиль клиента");
  expect(layout.titleFontSize).toBeLessThanOrEqual(34);
  expect(layout.titleLetterSpacing).toBe("normal");
  expect(layout.panelOverflowY).toBe("hidden");
  expect(layout.panelScrollHeight).toBeLessThanOrEqual(layout.panelClientHeight + 1);
  expect(layout.view.y).toBeGreaterThanOrEqual(layout.panel.y - 1);
  expect(layout.view.bottom).toBeLessThanOrEqual(layout.panel.bottom + 1);
  expect(layout.grid.bottom).toBeLessThanOrEqual(layout.panel.bottom + 1);
  expect(Math.abs(layout.mainColumn.bottom - layout.side.bottom)).toBeLessThanOrEqual(2);
  expect(layout.files.bottom).toBeLessThan(layout.tasks.y);
  expect(layout.card.bottom).toBeLessThan(layout.lawyer.y);
  expect(layout.lawyer.bottom).toBeLessThanOrEqual(layout.mainColumn.bottom);
  expect(Math.abs(layout.tasks.bottom - layout.lawyer.bottom)).toBeLessThanOrEqual(2);
  expect(layout.tasks.height).toBeGreaterThan(layout.files.height);
  expect(layout.tasks.height).toBeGreaterThan(layout.files.height * 1.35);
  expect(layout.taskBodyOverflowY).toMatch(/auto|scroll/);
  if (layout.firstTaskCardHeight > 0) {
    expect(layout.taskBodyClientHeight).toBeGreaterThan(layout.firstTaskCardHeight * 0.9);
  }
  expect(layout.back.width).toBeGreaterThanOrEqual(42);
  expect(layout.back.height).toBeGreaterThanOrEqual(42);
  expect(readonlyStyle.background).toBe("rgba(0, 0, 0, 0)");
  expect(readonlyStyle.borderWidth).toBe("0px");
  expect(Number.parseFloat(readonlyStyle.minHeight)).toBeLessThan(10);
  expect(statusStyle.background).toBe("rgba(0, 0, 0, 0)");
  expect(statusStyle.borderRadius).toBe("0px");
  expect(statusStyle.paddingLeft).toBe("0px");
  expect(statusStyle.color).toBe("rgb(224, 155, 75)");
  expect(hoverBackStyle.boxShadow).toBe("none");
  expect(hoverBackStyle.transform).toBe("none");
  expect(hoverEditStyle.boxShadow).toBe("none");
  expect(hoverEditStyle.transform).toBe("none");
  expect(activeBackStyle.boxShadow).toBe("none");
  expect(activeBackStyle.transform).toBe("none");
});

test("client profile editing, files and lawyer menu stay inside the screen", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);
  await openFirstClientProfile(page);

  await page.getByTestId("client-profile-edit-button").click();
  await expect(page.getByTestId("client-profile-input-fullName")).toBeVisible();
  await expect(page.getByTestId("client-profile-input-city")).toBeVisible();

  const nextName = "Попова Ника Артемовна UI";
  await page.getByTestId("client-profile-input-fullName").fill(nextName);
  await page.getByTestId("client-profile-input-city").fill("Екатеринбург");
  await page.getByTestId("client-profile-region-trigger").click();
  await expect(page.getByTestId("client-profile-region-option").filter({ hasText: "Челябинская область" }).first()).toBeVisible();
  await page.getByTestId("client-profile-region-option").filter({ hasText: "Челябинская область" }).first().click();
  await page.locator(".client-profile-status-dropdown .ui-select-trigger").click();
  await expect(page.locator(".client-profile-status-dropdown .ui-select-option").first()).toBeVisible();
  await page.locator(".client-profile-status-dropdown .ui-select-option").nth(1).click();
  await page.getByTestId("client-profile-save-button").click();
  await expect(page.getByTestId("client-profile-title")).toHaveText(nextName);
  await expect(page.getByTestId("client-profile-readonly-regionName")).toHaveText("Челябинская область");
  await expect(page.locator(".client-profile-status")).toBeVisible();

  await page.getByTestId("client-profile-lawyer-trigger").click();
  await expect(page.getByTestId("client-profile-lawyer-menu")).toBeVisible();
  await expect(page.locator(".client-profile-lawyer-option .client-profile-lawyer-role--regional").first()).toBeVisible();
  await expect(page.locator(".client-profile-lawyer-option .client-profile-lawyer-role--default").first()).toBeVisible();
  const lawyerMenuLayout = await page.evaluate(() => {
    const trigger = document.querySelector("[data-testid='client-profile-lawyer-trigger']")?.getBoundingClientRect();
    const menu = document.querySelector("[data-testid='client-profile-lawyer-menu']")?.getBoundingClientRect();
    const list = document.querySelector(".client-profile-lawyer-menu__list");
    const listStyle = list ? getComputedStyle(list) : null;
    return {
      trigger: trigger ? { y: trigger.y } : null,
      menu: menu ? { bottom: menu.bottom } : null,
      listOverflowY: listStyle?.overflowY || ""
    };
  });
  expect(lawyerMenuLayout.trigger).not.toBeNull();
  expect(lawyerMenuLayout.menu).not.toBeNull();
  expect(lawyerMenuLayout.menu.bottom).toBeLessThanOrEqual(lawyerMenuLayout.trigger.y - 8);
  expect(lawyerMenuLayout.listOverflowY).toBe("visible");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("client-profile-lawyer-menu")).toBeHidden();

  const [fileChooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.locator(".client-profile-files .client-profile-files__add").click()
  ]);
  await fileChooser.setFiles([
    {
      name: "client-extra-one.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("client extra one")
    },
    {
      name: "client-extra-two.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("client extra two")
    },
    {
      name: "client-extra-three.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("client extra three")
    }
  ]);
  await expect(page.locator(".client-profile-files")).toContainText("client-extra-three.txt", { timeout: 3000 });

  const fileLayout = await page.evaluate(() => {
    const readBox = (selector) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      return box ? { y: box.y, bottom: box.bottom, height: box.height } : null;
    };
    const body = document.querySelector(".client-profile-files__body");
    return {
      files: readBox(".client-profile-files"),
      tasks: readBox(".client-profile-tasks"),
      bodyClientHeight: body?.clientHeight || 0,
      bodyScrollHeight: body?.scrollHeight || 0,
      bodyOverflowY: body ? getComputedStyle(body).overflowY : ""
    };
  });
  expect(fileLayout.files).not.toBeNull();
  expect(fileLayout.tasks).not.toBeNull();
  expect(fileLayout.files.bottom).toBeLessThan(fileLayout.tasks.y);
  expect(fileLayout.bodyOverflowY).toMatch(/auto|scroll/);
  expect(fileLayout.bodyScrollHeight).toBeGreaterThan(fileLayout.bodyClientHeight);
});

test("client profile handles a dense client with separate lawyer block", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.getByTestId("clients-search-input").fill("Колесникова");
  await expect(page.locator(".clients-row")).toHaveCount(1);
  await page.locator(".clients-row").first().click();

  await expect(page.getByTestId("client-profile-title")).toHaveText("Колесникова Ольга Денисовна");
  await expect(page.locator(".client-profile-files .client-profile-files__meta")).toHaveText("4 / 10");
  await expect(page.locator(".client-profile-tasks .clients-map-panel__eyebrow")).toHaveText("Задачи по клиенту");
  await expect(page.locator(".client-profile-tasks .client-profile-side-panel__meta")).toHaveText("4");
  await expect(page.locator(".client-profile-files .clients-documents-item")).toHaveCount(4);
  await expect(page.locator(".client-profile-tasks .client-task-card")).toHaveCount(4);
  await expect(page.locator(".client-task-card", { hasText: "5 июня" })).toHaveCount(2);
  await expect(page.locator(".client-task-card", { hasText: "14 июня" })).toHaveCount(1);

  const denseLayout = await page.evaluate(() => {
    const readBox = (selector) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      return box ? { y: box.y, bottom: box.bottom, height: box.height } : null;
    };
    const filesBody = document.querySelector(".client-profile-files__body");
    const tasksBody = document.querySelector(".client-profile-tasks__body");

    return {
      mainColumn: readBox(".client-profile-main-column"),
      card: readBox(".client-profile-card"),
      lawyer: readBox(".client-profile-field--lawyer"),
      files: readBox(".client-profile-files"),
      tasks: readBox(".client-profile-tasks"),
      filesBodyClientHeight: filesBody?.clientHeight || 0,
      filesBodyScrollHeight: filesBody?.scrollHeight || 0,
      filesBodyOverflowY: filesBody ? getComputedStyle(filesBody).overflowY : "",
      tasksBodyClientHeight: tasksBody?.clientHeight || 0,
      tasksBodyScrollHeight: tasksBody?.scrollHeight || 0,
      tasksBodyOverflowY: tasksBody ? getComputedStyle(tasksBody).overflowY : ""
    };
  });

  expect(denseLayout.mainColumn).not.toBeNull();
  expect(denseLayout.card).not.toBeNull();
  expect(denseLayout.lawyer).not.toBeNull();
  expect(denseLayout.files).not.toBeNull();
  expect(denseLayout.tasks).not.toBeNull();
  expect(denseLayout.card.bottom).toBeLessThan(denseLayout.lawyer.y);
  expect(denseLayout.lawyer.bottom).toBeLessThanOrEqual(denseLayout.mainColumn.bottom);
  expect(denseLayout.files.bottom).toBeLessThan(denseLayout.tasks.y);
  expect(Math.abs(denseLayout.tasks.bottom - denseLayout.lawyer.bottom)).toBeLessThanOrEqual(2);
  expect(denseLayout.tasks.height).toBeGreaterThan(denseLayout.files.height);
  expect(denseLayout.filesBodyOverflowY).toMatch(/auto|scroll/);
  expect(denseLayout.filesBodyScrollHeight).toBeGreaterThan(denseLayout.filesBodyClientHeight);
  expect(denseLayout.tasksBodyOverflowY).toMatch(/auto|scroll/);
  expect(denseLayout.tasksBodyScrollHeight).toBeGreaterThan(denseLayout.tasksBodyClientHeight);
});

test("clients content starts after the sidebar in collapsed and expanded states", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);
  await page.mouse.move(900, 500);
  await page.waitForTimeout(360);

  const readLayout = () => page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element?.getBoundingClientRect();
      return box
        ? { x: box.x, y: box.y, right: box.right, width: box.width }
        : null;
    };

    return {
      sidebar: readBox(".sidebar__inner"),
      workspace: readBox(".workspace"),
      workspaceContentStart: (() => {
        const workspace = document.querySelector(".workspace");
        const box = workspace?.getBoundingClientRect();
        return box ? box.x + Number.parseFloat(getComputedStyle(workspace).paddingLeft) : 0;
      })(),
      panel: readBox(".workspace__panel--clients"),
      page: readBox(".clients-page")
    };
  });

  const collapsedLayout = await readLayout();
  expect(collapsedLayout.sidebar).not.toBeNull();
  expect(collapsedLayout.workspace).not.toBeNull();
  expect(collapsedLayout.panel).not.toBeNull();
  expect(collapsedLayout.page).not.toBeNull();
  expect(collapsedLayout.workspaceContentStart).toBeGreaterThanOrEqual(collapsedLayout.sidebar.right + 16);
  expect(collapsedLayout.panel.x).toBeGreaterThanOrEqual(collapsedLayout.sidebar.right + 16);
  expect(collapsedLayout.page.x).toBeGreaterThanOrEqual(collapsedLayout.sidebar.right + 16);

  await page.locator(".sidebar").hover();
  await page.waitForTimeout(360);

  const expandedLayout = await readLayout();
  expect(expandedLayout.sidebar.width).toBeGreaterThan(collapsedLayout.sidebar.width + 120);
  expect(expandedLayout.workspaceContentStart).toBeGreaterThan(collapsedLayout.workspaceContentStart + 100);
  expect(expandedLayout.panel.x).toBeGreaterThan(collapsedLayout.panel.x + 100);
  expect(expandedLayout.page.x).toBeGreaterThan(collapsedLayout.page.x + 100);
  expect(expandedLayout.workspaceContentStart).toBeGreaterThanOrEqual(expandedLayout.sidebar.right + 16);
  expect(expandedLayout.panel.x).toBeGreaterThanOrEqual(expandedLayout.sidebar.right + 16);
  expect(expandedLayout.page.x).toBeGreaterThanOrEqual(expandedLayout.sidebar.right + 16);
});

test("clients map keeps its default position before region selection", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  await expect(page.locator(".clients-map-card--with-context")).toHaveCount(0);
  await expect(page.locator(".clients-map-courts-panel")).toBeHidden();
  await expect(page.locator(".clients-map-files-dock")).toBeHidden();

  const layout = await page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element?.getBoundingClientRect();
      return box
        ? { x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height }
        : null;
    };

    return {
      page: readBox(".clients-page"),
      card: readBox(".clients-map-card"),
      canvas: readBox(".clients-map-card__canvas"),
      trigger: readBox("[data-testid='clients-region-trigger']"),
      mapSvg: readBox("#clients-region-map svg"),
      data: readBox(".clients-data-block")
    };
  });

  expect(layout.page).not.toBeNull();
  expect(layout.card).not.toBeNull();
  expect(layout.canvas).not.toBeNull();
  expect(layout.trigger).not.toBeNull();
  expect(layout.mapSvg).not.toBeNull();
  expect(layout.data).not.toBeNull();
  expect(layout.card.x).toBeGreaterThanOrEqual(layout.page.x - 1);
  expect(layout.card.right).toBeLessThanOrEqual(layout.page.right + 1);
  expect(layout.card.height).toBeGreaterThanOrEqual(360);
  expect(layout.canvas.x).toBeGreaterThanOrEqual(layout.card.x);
  expect(layout.canvas.right).toBeLessThanOrEqual(layout.card.right);
  expect(layout.canvas.height).toBeGreaterThan(300);
  expect(layout.trigger.x).toBeGreaterThan(layout.card.x + layout.card.width / 2);
  expect(layout.trigger.right).toBeLessThanOrEqual(layout.card.right - 8);
  expect(layout.trigger.y).toBeGreaterThanOrEqual(layout.card.y + 16);
  expect(layout.mapSvg.width).toBeGreaterThan(600);
  expect(layout.mapSvg.height).toBeGreaterThan(300);
  expect(layout.data.y).toBeGreaterThanOrEqual(layout.card.bottom + 12);
});

test("clients map keeps fixed layout when a region is selected", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  const defaultLayout = await page.evaluate(() => {
    const card = document.querySelector(".clients-map-card")?.getBoundingClientRect();
    const canvas = document.querySelector(".clients-map-card__canvas")?.getBoundingClientRect();
    const trigger = document.querySelector("[data-testid='clients-region-trigger']")?.getBoundingClientRect();
    return {
      card: card ? { x: card.x, y: card.y, right: card.right, bottom: card.bottom, width: card.width, height: card.height } : null,
      canvas: canvas ? { height: canvas.height } : null,
      trigger: trigger ? { x: trigger.x, y: trigger.y, right: trigger.right } : null
    };
  });

  await page.getByTestId("clients-region-trigger").click();
  await page.getByTestId("clients-region-option").nth(1).click();
  await expect(page.locator(".clients-map-card--with-context")).toBeVisible();
  await expect(page.locator(".clients-map-courts-panel")).toBeVisible();
  await expect(page.locator(".clients-map-files-dock")).toBeVisible();
  await expect(page.locator(".clients-map-card--context-entering")).toBeHidden();

  const selectedLayout = await page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element?.getBoundingClientRect();
      return box
        ? { x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height }
        : null;
    };
    const cardStyle = getComputedStyle(document.querySelector(".clients-map-card"));
    const triggerStyle = getComputedStyle(document.querySelector("[data-testid='clients-region-trigger']"));

    return {
      card: readBox(".clients-map-card"),
      canvas: readBox(".clients-map-card__canvas"),
      courts: readBox(".clients-map-courts-panel"),
      files: readBox(".clients-map-files-dock"),
      trigger: readBox("[data-testid='clients-region-trigger']"),
      mapSvg: readBox("#clients-region-map svg"),
      data: readBox(".clients-data-block"),
      cardBackground: cardStyle.backgroundColor,
      triggerBackground: triggerStyle.backgroundColor
    };
  });

  expect(defaultLayout.card).not.toBeNull();
  expect(defaultLayout.canvas).not.toBeNull();
  expect(defaultLayout.trigger).not.toBeNull();
  expect(selectedLayout.card).not.toBeNull();
  expect(selectedLayout.canvas).not.toBeNull();
  expect(selectedLayout.courts).not.toBeNull();
  expect(selectedLayout.files).not.toBeNull();
  expect(selectedLayout.trigger).not.toBeNull();
  expect(selectedLayout.mapSvg).not.toBeNull();
  expect(Math.abs(selectedLayout.card.height - defaultLayout.card.height)).toBeLessThanOrEqual(1);
  expect(Math.abs(selectedLayout.card.y - defaultLayout.card.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(selectedLayout.trigger.right - defaultLayout.trigger.right)).toBeLessThanOrEqual(1);
  expect(Math.abs(selectedLayout.trigger.y - defaultLayout.trigger.y)).toBeLessThanOrEqual(1);
  expect(selectedLayout.canvas.height).toBeLessThan(defaultLayout.canvas.height);
  expect(selectedLayout.courts.x).toBeGreaterThanOrEqual(selectedLayout.card.x + 12);
  expect(selectedLayout.courts.x).toBeLessThan(selectedLayout.canvas.x);
  expect(selectedLayout.courts.right).toBeLessThan(selectedLayout.canvas.right);
  expect(selectedLayout.courts.width).toBeLessThan(selectedLayout.card.width / 2);
  expect(selectedLayout.files.x).toBeGreaterThanOrEqual(selectedLayout.canvas.x - 1);
  expect(selectedLayout.files.y).toBeGreaterThanOrEqual(selectedLayout.canvas.bottom - 4);
  expect(selectedLayout.files.right).toBeLessThanOrEqual(selectedLayout.card.right + 1);
  expect(selectedLayout.files.bottom).toBeLessThanOrEqual(selectedLayout.card.bottom - 16);
  expect(selectedLayout.trigger.bottom).toBeLessThan(selectedLayout.files.y);
  expect(selectedLayout.mapSvg.width).toBeGreaterThan(500);
  expect(selectedLayout.mapSvg.height).toBeGreaterThan(260);
  expect(selectedLayout.data.y).toBeGreaterThanOrEqual(selectedLayout.card.bottom + 12);
  expect(selectedLayout.cardBackground).toMatch(/^rgb\(/);
  expect(selectedLayout.triggerBackground).toMatch(/^rgb\(/);
});

test("clients map empty regions keep their selected name and inspector state", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  await expect(page.locator("#clients-region-map [data-region-ident]").first()).toBeVisible();
  const emptyRegion = await page.evaluate(() => {
    const regionElements = [...document.querySelectorAll("#clients-region-map [data-region-ident]")];
    const optionNames = new Set(
      [...document.querySelectorAll("[data-testid='clients-region-option']")]
        .map((element) => element.textContent.trim())
        .filter(Boolean)
    );
    const target = regionElements.find((element) => {
      const titleText = element.querySelector("title")?.textContent || "";
      const regionName = element.getAttribute("data-region-name") || "";
      return titleText.includes(" - 0 ") && regionName && !optionNames.has(regionName);
    }) || regionElements.find((element) => {
      const titleText = element.querySelector("title")?.textContent || "";
      return titleText.includes(" - 0 ") && element.getAttribute("data-region-name");
    });
    return target
      ? {
          ident: target.getAttribute("data-region-ident"),
          name: target.getAttribute("data-region-name")
        }
      : null;
  });

  expect(emptyRegion).not.toBeNull();
  expect(emptyRegion.name).toBeTruthy();
  await page.locator(`#clients-region-map [data-region-ident="${emptyRegion.ident}"]`).first().click({ force: true });

  await expect(page.locator(".clients-map-card--with-context")).toBeVisible();
  await expect(page.getByTestId("clients-region-trigger")).toContainText(emptyRegion.name);
  await expect(page.locator(".clients-map-courts-panel__title", { hasText: emptyRegion.name })).toBeVisible();
  await expect(page.locator(".clients-map-courts-panel")).toBeVisible();
  await expect(page.locator(".clients-map-files-dock")).toBeVisible();
  await expect(page.locator(".clients-map-courts-panel__meta").filter({ hasText: "0" })).toBeVisible();
  await expect(page.locator(".clients-map-files-dock__meta")).toContainText("0 /");
});

test("clients page starts at the top after reload", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.locator(".workspace__panel--clients").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect.poll(() =>
    page.locator(".workspace__panel--clients").evaluate((element) => element.scrollTop)
  ).toBeGreaterThan(0);

  await page.reload();
  await expect(page.locator(".clients-page")).toBeVisible();
  await expect.poll(() =>
    page.locator(".workspace__panel--clients").evaluate((element) => element.scrollTop)
  ).toBe(0);
});

test("clients search resets pagination and keeps empty state stable", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.locator(".clients-pagination__button--arrow").nth(1).click();
  await expect(page.locator(".clients-pagination__summary")).toHaveText("2 / 9");

  const searchInput = page.getByTestId("clients-search-input");
  await searchInput.fill("Попова");
  await expect(page.locator(".clients-pagination__summary")).toHaveText("1 / 1");
  await expect(page.locator(".clients-row")).toHaveCount(1);
  await expect(page.locator(".clients-row").first()).toContainText("Попова");
  await expect(page.locator(".clients-table__footer")).toBeVisible();
  await expect(page.locator(".clients-pagination")).toBeVisible();

  await searchInput.fill("несуществующий клиент 999");
  await expect(page.locator(".clients-row")).toHaveCount(0);
  await expect(page.locator(".clients-empty")).toBeVisible();
  await expect(page.locator(".clients-pagination__summary")).toHaveText("1 / 1");
  await expect(page.locator(".clients-table__footer")).toBeVisible();

  await searchInput.fill("");
  await expect(page.locator(".clients-row")).toHaveCount(6);
  await expect(page.locator(".clients-pagination__summary")).toHaveText("1 / 9");
});

test("clients profile back restores the list position", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  const workspacePanel = page.locator(".workspace__panel--clients");
  await workspacePanel.evaluate((element) => {
    element.scrollTop = 120;
  });
  const scrollBeforeProfile = await workspacePanel.evaluate((element) => element.scrollTop);
  expect(scrollBeforeProfile).toBeGreaterThan(80);

  await page.locator(".clients-row").first().click();
  await expect(page.getByTestId("client-profile-view")).toBeVisible();
  await expect.poll(() => workspacePanel.evaluate((element) => element.scrollTop)).toBe(0);

  await page.evaluate(() => {
    window.__clientProfileReturnProbe = {
      returningSeen: false,
      visibleWhileReturning: false
    };

    const inspectReturnState = () => {
      const layout = document.querySelector(".clients-layout");
      if (!layout || !layout.classList.contains("clients-layout--returning")) {
        return;
      }

      const style = getComputedStyle(layout);
      window.__clientProfileReturnProbe.returningSeen = true;
      if (style.display !== "none" && Number.parseFloat(style.opacity || "1") > 0.05) {
        window.__clientProfileReturnProbe.visibleWhileReturning = true;
      }
    };

    window.__clientProfileReturnObserver?.disconnect?.();
    window.__clientProfileReturnObserver = new MutationObserver(inspectReturnState);
    window.__clientProfileReturnObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["class", "style"],
      childList: true,
      subtree: true
    });
    inspectReturnState();
  });

  await page.locator(".client-profile-view__back").click();
  await expect(page.locator(".clients-page")).toBeVisible();
  await expect.poll(() => workspacePanel.evaluate((element) => element.scrollTop))
    .toBeGreaterThanOrEqual(scrollBeforeProfile - 16);
  const returnProbe = await page.evaluate(() => {
    window.__clientProfileReturnObserver?.disconnect?.();
    return window.__clientProfileReturnProbe;
  });
  expect(returnProbe.returningSeen).toBe(true);
  expect(returnProbe.visibleWhileReturning).toBe(false);
});

test("clients table keeps dense CRM grid layout", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.locator(".workspace__panel--clients").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await page.waitForTimeout(250);
  await page.locator(".clients-row").first().hover();
  const hoverLayout = await page.evaluate(() => {
    const firstRowStyle = getComputedStyle(document.querySelector(".clients-row"));
    return {
      background: firstRowStyle.backgroundColor,
      shadow: firstRowStyle.boxShadow
    };
  });
  await page.locator(".clients-toolbar .ui-select-trigger").click();
  await expect(page.locator(".clients-toolbar .ui-dropdown__panel")).toBeVisible();

  const tableLayout = await page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element?.getBoundingClientRect();
      return box
        ? { x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height }
        : null;
    };
    const rowStatus = document.querySelector(".clients-row .clients-status");
    const rowStatusStyle = getComputedStyle(rowStatus);
    const selectedStatus = document.querySelector(".clients-toolbar .clients-status");
    const selectedStatusStyle = getComputedStyle(selectedStatus);
    const courtStatusChip = document.querySelector(".clients-toolbar .clients-status-chip--court");
    const courtStatusChipStyle = getComputedStyle(courtStatusChip);
    const firstStatusOption = document.querySelector(".clients-toolbar .ui-select-option");
    const firstStatusOptionStyle = getComputedStyle(firstStatusOption);
    const dropdown = document.querySelector(".clients-toolbar .ui-dropdown__panel");
    const paginationArrowStyle = getComputedStyle(document.querySelector(".clients-pagination__button--arrow"));
    const headCells = Array.from(document.querySelectorAll(".clients-table__head > *")).map((element) => element.getBoundingClientRect().width);
    const rows = Array.from(document.querySelectorAll(".clients-row"));
    const nearestEventDates = rows.map((row) => row.dataset.nearestEventDate || "");
    const nearestEventLabels = rows.map((row) => row.querySelector(".clients-event__date")?.textContent?.trim() || "");
    const nearestEventTitles = rows.map((row) => row.querySelector(".clients-event__title")?.textContent?.trim() || "");

    return {
      toolbar: readBox(".clients-toolbar"),
      counter: readBox(".clients-toolbar > div:first-child"),
      search: readBox(".clients-toolbar input"),
      table: readBox(".clients-table"),
      body: readBox(".clients-table__body"),
      head: readBox(".clients-table__head"),
      firstRow: readBox(".clients-row"),
      footer: readBox(".clients-table__footer"),
      pagination: readBox(".clients-pagination"),
      dropdown: readBox(".clients-toolbar .ui-dropdown__panel"),
      headCells,
      rowCount: document.querySelectorAll(".clients-row").length,
      statusBackground: rowStatusStyle.backgroundColor,
      statusBorderRadius: rowStatusStyle.borderRadius,
      statusBorderWidth: rowStatusStyle.borderWidth,
      statusColor: rowStatusStyle.color,
      selectedStatusBackground: selectedStatusStyle.backgroundColor,
      courtStatusChipBackground: courtStatusChipStyle.backgroundColor,
      firstStatusOptionBorderBottom: firstStatusOptionStyle.borderBottomWidth,
      tableBodyOverflowY: getComputedStyle(document.querySelector(".clients-table__body")).overflowY,
      tableBodyTransitionDuration: getComputedStyle(document.querySelector(".clients-table__body")).transitionDuration,
      footerBorderTopWidth: getComputedStyle(document.querySelector(".clients-table__footer")).borderTopWidth,
      footerHasTransitioningClass: document.querySelector(".clients-table__footer").classList.contains("clients-table__footer--transitioning"),
      paginationArrowBorderWidth: paginationArrowStyle.borderTopWidth,
      paginationArrowShadow: paginationArrowStyle.boxShadow,
      statusOptionCount: document.querySelectorAll(".clients-toolbar .ui-select-option").length,
      paginationText: document.querySelector(".clients-pagination__summary")?.textContent || "",
      dropdownZIndex: Number.parseInt(getComputedStyle(dropdown).zIndex, 10) || 0,
      nearestEventDates,
      nearestEventLabels,
      nearestEventTitles
    };
  });

  expect(tableLayout.toolbar).not.toBeNull();
  expect(tableLayout.counter).not.toBeNull();
  expect(tableLayout.search).not.toBeNull();
  expect(tableLayout.table).not.toBeNull();
  expect(tableLayout.body).not.toBeNull();
  expect(tableLayout.head).not.toBeNull();
  expect(tableLayout.firstRow).not.toBeNull();
  expect(tableLayout.footer).not.toBeNull();
  expect(tableLayout.pagination).not.toBeNull();
  expect(tableLayout.dropdown).not.toBeNull();

  expect(tableLayout.rowCount).toBe(6);
  expect(tableLayout.counter.height).toBeGreaterThanOrEqual(48);
  expect(tableLayout.search.width).toBeGreaterThan(tableLayout.counter.width);
  expect(tableLayout.table.height).toBeGreaterThanOrEqual(520);
  expect(tableLayout.table.height).toBeLessThanOrEqual(560);
  expect(tableLayout.head.height).toBeGreaterThanOrEqual(46);
  expect(tableLayout.firstRow.height).toBeGreaterThanOrEqual(68);
  expect(tableLayout.firstRow.height).toBeLessThanOrEqual(78);
  expect(tableLayout.footer.y).toBeGreaterThan(tableLayout.firstRow.bottom);
  expect(tableLayout.pagination.x).toBeGreaterThan(tableLayout.footer.x + tableLayout.footer.width / 2);
  expect(tableLayout.pagination.right).toBeLessThanOrEqual(tableLayout.footer.right);
  expect(tableLayout.pagination.right).toBeGreaterThan(tableLayout.footer.right - 30);
  expect(tableLayout.footerBorderTopWidth).toBe("0px");
  expect(tableLayout.footerHasTransitioningClass).toBe(false);
  expect(tableLayout.paginationArrowBorderWidth).toBe("0px");
  expect(tableLayout.paginationArrowShadow).toBe("none");
  expect(tableLayout.tableBodyOverflowY).toMatch(/auto|scroll/);
  expect(tableLayout.tableBodyTransitionDuration).toContain("0.18s");
  expect(tableLayout.paginationText).toBe("1 / 9");
  expect(tableLayout.headCells).toHaveLength(5);
  expect(tableLayout.headCells[0]).toBeGreaterThan(tableLayout.headCells[1]);
  expect(tableLayout.headCells[0] / tableLayout.headCells[1]).toBeLessThan(1.45);
  expect(tableLayout.nearestEventDates).toHaveLength(6);
  expect(tableLayout.nearestEventDates.every(Boolean)).toBe(true);
  expect(tableLayout.nearestEventDates).toEqual([...tableLayout.nearestEventDates].sort());
  expect(tableLayout.nearestEventLabels.every((label) => label && label !== "Нет событий")).toBe(true);
  expect(tableLayout.nearestEventTitles.every((title) => title && title !== "—")).toBe(true);
  expect(tableLayout.statusBackground).toBe("rgba(0, 0, 0, 0)");
  expect(tableLayout.statusColor).not.toBe("rgb(255, 255, 255)");
  expect(tableLayout.statusBorderRadius).toBe("0px");
  expect(tableLayout.statusBorderWidth).toBe("0px");
  expect(tableLayout.selectedStatusBackground).toBe("rgba(0, 0, 0, 0)");
  expect(tableLayout.courtStatusChipBackground).toBe("rgba(0, 0, 0, 0)");
  expect(tableLayout.statusOptionCount).toBeGreaterThan(6);
  expect(tableLayout.firstStatusOptionBorderBottom).toBe("1px");
  expect(hoverLayout.background).not.toBe("rgba(0, 0, 0, 0)");
  expect(hoverLayout.shadow).toContain("inset");
  expect(tableLayout.dropdown.width).toBeGreaterThanOrEqual(280);
  expect(tableLayout.dropdown.width).toBeLessThanOrEqual(340);
  expect(tableLayout.dropdownZIndex).toBeGreaterThanOrEqual(30);

  await page.locator(".clients-pagination__button--arrow").nth(1).click();
  await expect(page.locator(".clients-pagination")).toBeVisible();
  await expect(page.locator(".clients-table__footer")).not.toHaveClass(/clients-table__footer--transitioning/);
  await expect(page.locator(".clients-pagination__summary")).toHaveText("2 / 9");
});

test("clients region file upload shows progress animation", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.getByTestId("clients-region-trigger").click();
  await page.getByTestId("clients-region-option").nth(1).click();
  await expect(page.locator(".clients-map-files-dock")).toBeVisible();

  await page.evaluate(() => {
    window.__clientsUploadAnimationProbe = {
      seen: false,
      afterHeight: "",
      afterWidth: "",
      background: ""
    };

    const markUploadState = () => {
      const uploadingItem = document.querySelector(".clients-documents-item--uploading");
      if (!uploadingItem) {
        return;
      }

      const itemStyle = getComputedStyle(uploadingItem);
      const progressStyle = getComputedStyle(uploadingItem, "::after");
      window.__clientsUploadAnimationProbe = {
        seen: true,
        afterHeight: progressStyle.height,
        afterWidth: progressStyle.width,
        background: itemStyle.backgroundImage || itemStyle.background
      };
    };

    const target = document.querySelector(".clients-map-files-dock");
    window.__clientsUploadAnimationObserver?.disconnect?.();
    window.__clientsUploadAnimationObserver = new MutationObserver(markUploadState);
    window.__clientsUploadAnimationObserver.observe(target, {
      attributes: true,
      attributeFilter: ["class", "style"],
      childList: true,
      subtree: true
    });
    markUploadState();
  });

  const [fileChooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.locator(".clients-map-files-dock__add").click()
  ]);
  await fileChooser.setFiles({
    name: "region-animation-check.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("region upload animation check")
  });

  await expect.poll(
    () => page.evaluate(() => {
      const probe = window.__clientsUploadAnimationProbe || {};
      return probe.seen === true && Number.parseFloat(probe.afterWidth || "0") > 0;
    }),
    { timeout: 2000 }
  ).toBe(true);

  const animationProbe = await page.evaluate(() => {
    window.__clientsUploadAnimationObserver?.disconnect?.();
    return window.__clientsUploadAnimationProbe;
  });
  expect(animationProbe.afterHeight).not.toBe("0px");
  expect(Number.parseFloat(animationProbe.afterWidth)).toBeGreaterThan(0);
  expect(animationProbe.background).toContain("linear-gradient");

  const uploadedRegionDocument = page.locator(".clients-documents-item", { hasText: "region-animation-check.txt" });
  await expect(page.locator(".clients-map-files-dock")).toContainText("region-animation-check.txt");
  await expect(uploadedRegionDocument).not.toHaveClass(/clients-documents-item--uploading/, { timeout: 2000 });
});

test("clients region selection keeps courts and file uploads available", async ({ page }) => {
  await completeMockLogin(page);
  await goToClientsTab(page);

  const initialLayout = await page.evaluate(() => {
    const headingBox = document.querySelector(".clients-page__heading")?.getBoundingClientRect();
    const mapBox = document.querySelector(".clients-map-card")?.getBoundingClientRect();
    const canvasBox = document.querySelector(".clients-map-card__canvas")?.getBoundingClientRect();
    return {
      headingGap: headingBox && mapBox ? mapBox.y - headingBox.bottom : 0,
      cardHeight: mapBox?.height || 0,
      canvasHeight: canvasBox?.height || 0
    };
  });
  await expect(page.locator(".clients-map-courts-panel")).toBeHidden();
  await expect(page.locator(".clients-map-files-dock")).toBeHidden();

  await page.getByTestId("clients-region-trigger").click();
  await page.getByTestId("clients-region-option").nth(1).click();
  await expect(page.locator(".clients-map-card--context-entering")).toBeVisible();
  const regionAnimationState = await page.evaluate(() => ({
    canvasAnimationName: getComputedStyle(document.querySelector(".clients-map-card__canvas")).animationName,
    svgAnimationName: getComputedStyle(document.querySelector("#clients-region-map svg")).animationName,
    triggerBefore: document.querySelector("[data-testid='clients-region-trigger']")?.getBoundingClientRect().toJSON()
  }));
  await expect(page.locator(".clients-map-card--with-context")).toBeVisible();
  await expect(page.locator(".clients-map-courts-panel")).toBeVisible();
  await expect(page.locator(".clients-map-files-dock")).toBeVisible();
  await expect(page.locator(".clients-region-court-item")).toHaveCount(2);
  await expect(page.locator(".clients-documents-item")).toHaveCount(2);

  const selectedRegionLayout = await page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element?.getBoundingClientRect();
      return box
        ? { x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height }
        : null;
    };

    return {
      card: readBox(".clients-map-card"),
      canvas: readBox(".clients-map-card__canvas"),
      courts: readBox(".clients-map-courts-panel"),
      files: readBox(".clients-map-files-dock"),
      data: readBox(".clients-data-block"),
      trigger: readBox("[data-testid='clients-region-trigger']"),
      courtBackground: getComputedStyle(document.querySelector(".clients-map-courts-panel")).backgroundColor,
      filesBackground: getComputedStyle(document.querySelector(".clients-map-files-dock")).backgroundColor,
      triggerBackground: getComputedStyle(document.querySelector("[data-testid='clients-region-trigger']")).backgroundColor,
      courtBodyOverflowX: getComputedStyle(document.querySelector(".clients-map-courts-panel__body")).overflowX,
      courtBodyOverflowY: getComputedStyle(document.querySelector(".clients-map-courts-panel__body")).overflowY,
      filesScrollerOverflowX: getComputedStyle(document.querySelector(".clients-map-files-dock__scroller")).overflowX,
      filesScrollerOverflowY: getComputedStyle(document.querySelector(".clients-map-files-dock__scroller")).overflowY,
      fileIconHeight: document.querySelector(".clients-documents-item__icon-image")?.getBoundingClientRect().height || 0,
      mapSvg: readBox("#clients-region-map svg"),
      mapPathCount: document.querySelectorAll("#clients-region-map path").length,
      courtNameFontSize: getComputedStyle(document.querySelector(".clients-region-court-item__name")).fontSize,
      fileNameFontSize: getComputedStyle(document.querySelector(".clients-documents-item__label")).fontSize
    };
  });

  expect(initialLayout.headingGap).toBeGreaterThanOrEqual(22);
  expect(selectedRegionLayout.card).not.toBeNull();
  expect(selectedRegionLayout.canvas).not.toBeNull();
  expect(selectedRegionLayout.courts).not.toBeNull();
  expect(selectedRegionLayout.files).not.toBeNull();
  expect(selectedRegionLayout.data).not.toBeNull();
  expect(selectedRegionLayout.trigger).not.toBeNull();
  expect(Math.abs(selectedRegionLayout.card.height - initialLayout.cardHeight)).toBeLessThanOrEqual(1);
  expect(Math.abs(selectedRegionLayout.trigger.right - regionAnimationState.triggerBefore.right)).toBeLessThanOrEqual(1);
  expect(Math.abs(selectedRegionLayout.trigger.y - regionAnimationState.triggerBefore.y)).toBeLessThanOrEqual(1);
  expect(selectedRegionLayout.canvas.height).toBeLessThan(initialLayout.canvasHeight);
  expect(selectedRegionLayout.courts.x).toBeLessThan(selectedRegionLayout.canvas.x);
  expect(selectedRegionLayout.courts.height).toBeGreaterThan(selectedRegionLayout.canvas.height);
  expect(selectedRegionLayout.files.x).toBeGreaterThanOrEqual(selectedRegionLayout.canvas.x - 1);
  expect(selectedRegionLayout.files.y).toBeGreaterThanOrEqual(selectedRegionLayout.canvas.bottom - 4);
  expect(selectedRegionLayout.files.right).toBeLessThanOrEqual(selectedRegionLayout.card.right + 1);
  expect(selectedRegionLayout.data.y).toBeGreaterThanOrEqual(selectedRegionLayout.card.bottom + 12);
  expect(selectedRegionLayout.courtBodyOverflowX).toBe("hidden");
  expect(selectedRegionLayout.courtBodyOverflowY).toBe("auto");
  expect(selectedRegionLayout.filesScrollerOverflowX).toBe("auto");
  expect(selectedRegionLayout.filesScrollerOverflowY).toBe("hidden");
  expect(selectedRegionLayout.fileIconHeight).toBeLessThanOrEqual(20);
  expect(selectedRegionLayout.courtBackground).not.toContain("rgba");
  expect(selectedRegionLayout.filesBackground).not.toContain("rgba");
  expect(selectedRegionLayout.triggerBackground).not.toContain("rgba");
  expect(selectedRegionLayout.mapSvg).not.toBeNull();
  expect(selectedRegionLayout.mapSvg.width).toBeGreaterThan(500);
  expect(selectedRegionLayout.mapSvg.height).toBeGreaterThan(260);
  expect(selectedRegionLayout.mapPathCount).toBeGreaterThan(100);
  expect(regionAnimationState.canvasAnimationName).toBe("none");
  expect(regionAnimationState.svgAnimationName).toContain("clients-map-svg-settle");
  expect(selectedRegionLayout.fileNameFontSize).toBe(selectedRegionLayout.courtNameFontSize);
  await expect(page.locator(".clients-map-card--context-entering")).toHaveCount(0, { timeout: 1200 });

  await page.locator(".account-panel-trigger").click();
  await expect(page.locator(".account-modal")).toBeVisible();
  const closeButtonStyles = await page.evaluate(() => {
    const pick = (selector) => {
      const element = document.querySelector(selector);
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return {
        width: Math.round(box.width),
        height: Math.round(box.height),
        borderRadius: style.borderRadius,
        backgroundColor: style.backgroundColor,
        borderColor: style.borderColor,
        color: style.color,
        boxShadow: style.boxShadow,
        outlineStyle: style.outlineStyle
      };
    };

    return {
      account: pick(".account-modal .account-modal__close"),
      edit: pick(".clients-region-court-item__edit"),
      court: pick(".clients-region-court-item__delete"),
      file: pick(".clients-documents-item__remove")
    };
  });
  expect(closeButtonStyles.edit).toEqual(closeButtonStyles.account);
  expect(closeButtonStyles.court).toEqual(closeButtonStyles.account);
  expect(closeButtonStyles.file).toEqual(closeButtonStyles.account);
  await page.locator(".account-modal .account-modal__close").click();
  await expect(page.locator(".account-modal")).toBeHidden();

  const courtActionAlignment = await page.evaluate(() => {
    const centerY = (selector) => {
      const box = document.querySelector(selector).getBoundingClientRect();
      return box.y + box.height / 2;
    };

    return {
      chevron: centerY(".clients-region-court-item__chevron"),
      edit: centerY(".clients-region-court-item__edit"),
      remove: centerY(".clients-region-court-item__delete")
    };
  });
  expect(Math.abs(courtActionAlignment.chevron - courtActionAlignment.edit)).toBeLessThanOrEqual(1);
  expect(Math.abs(courtActionAlignment.remove - courtActionAlignment.edit)).toBeLessThanOrEqual(1);
  await page.locator(".clients-region-court-item__edit").first().hover();
  await expect(page.locator(".clients-region-court-item__edit").first()).toHaveCSS("transform", "none");

  const focusedRemoveButtonStyles = await page.locator(".clients-documents-item__remove").first().evaluate((element) => {
    element.focus();
    const style = getComputedStyle(element);
    return {
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
      borderColor: style.borderColor
    };
  });
  expect(focusedRemoveButtonStyles.boxShadow).toBe("none");
  expect(focusedRemoveButtonStyles.outlineStyle).toBe("none");
  expect(focusedRemoveButtonStyles.borderColor).toBe(closeButtonStyles.account.borderColor);

  await page.locator(".clients-region-court-item__edit").first().click();
  await expect(page.locator(".clients-region-court-editor-screen")).toBeVisible();
  const courtEditorLayout = await page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element.getBoundingClientRect();
      return { y: box.y, bottom: box.bottom, width: box.width, height: box.height };
    };
    const field = document.querySelector(".clients-region-court-editor__field");
    const textarea = document.querySelector(".clients-region-court-editor__textarea");
    const form = document.querySelector(".clients-region-court-editor");

    return {
      panel: readBox(".clients-map-courts-panel"),
      form: readBox(".clients-region-court-editor"),
      actions: readBox(".clients-region-court-editor__actions"),
      firstField: readBox(".clients-region-court-editor__field"),
      firstTextarea: readBox(".clients-region-court-editor__textarea"),
      fieldBorderWidth: getComputedStyle(field).borderTopWidth,
      fieldBackground: getComputedStyle(field).backgroundColor,
      textareaBorderWidth: getComputedStyle(textarea).borderTopWidth,
      hintDisplay: getComputedStyle(document.querySelector(".clients-region-court-editor__hint")).display,
      editorHeaderDisplay: getComputedStyle(document.querySelector(".clients-map-courts-panel__title-wrap--editing")).display,
      oldEditorHeaderDisplay: getComputedStyle(document.querySelector(".clients-region-court-editor-screen__header")).display,
      formOverflowY: getComputedStyle(form).overflowY,
      backButton: readBox(".clients-map-courts-panel__back"),
      backGlyph: readBox(".clients-map-courts-panel__back-glyph"),
      noteTextarea: readBox(".clients-region-court-editor__field:nth-of-type(3) .clients-region-court-editor__textarea"),
      noteOverflowY: getComputedStyle(document.querySelector(".clients-region-court-editor__field:nth-of-type(3) .clients-region-court-editor__textarea")).overflowY
    };
  });
  expect(courtEditorLayout.fieldBorderWidth).toBe("0px");
  expect(courtEditorLayout.fieldBackground).toBe("rgba(0, 0, 0, 0)");
  expect(courtEditorLayout.textareaBorderWidth).toBe("1px");
  expect(courtEditorLayout.hintDisplay).toBe("none");
  expect(courtEditorLayout.editorHeaderDisplay).toBe("grid");
  expect(courtEditorLayout.oldEditorHeaderDisplay).toBe("none");
  expect(courtEditorLayout.formOverflowY).toBe("auto");
  expect(courtEditorLayout.form.bottom).toBeLessThanOrEqual(courtEditorLayout.panel.bottom + 1);
  expect(courtEditorLayout.actions.bottom).toBeLessThanOrEqual(courtEditorLayout.panel.bottom + 1);
  expect(courtEditorLayout.firstTextarea.y).toBeGreaterThan(courtEditorLayout.firstField.y);
  expect(Math.round(courtEditorLayout.backButton.width)).toBe(36);
  expect(Math.round(courtEditorLayout.backButton.height)).toBe(36);
  expect(courtEditorLayout.backGlyph.width).toBeGreaterThanOrEqual(8);
  expect(courtEditorLayout.noteTextarea.height).toBeGreaterThanOrEqual(88);
  expect(courtEditorLayout.noteOverflowY).toBe("auto");
  await page.locator(".clients-map-courts-panel__back").click();
  await expect(page.locator(".clients-region-court-editor-screen")).toBeHidden();

  await page.locator(".clients-region-panel__add").click();
  await expect(page.locator(".clients-region-court-editor-screen")).toBeVisible();
  await expect(page.locator(".clients-map-courts-panel__title-wrap--editing")).toContainText("Создание карточки суда");
  const courtCreateLayout = await page.evaluate(() => {
    const panel = document.querySelector(".clients-map-courts-panel").getBoundingClientRect();
    const actions = document.querySelector(".clients-region-court-editor__actions").getBoundingClientRect();
    return {
      fieldCount: document.querySelectorAll(".clients-region-court-editor__field").length,
      textareaHeights: Array.from(document.querySelectorAll(".clients-region-court-editor__textarea")).map(
        (element) => Math.round(element.getBoundingClientRect().height)
      ),
      actionsBottom: actions.bottom,
      panelBottom: panel.bottom
    };
  });
  expect(courtCreateLayout.fieldCount).toBe(3);
  expect(courtCreateLayout.textareaHeights[0]).toBeLessThanOrEqual(52);
  expect(courtCreateLayout.textareaHeights[1]).toBeLessThanOrEqual(52);
  expect(courtCreateLayout.textareaHeights[2]).toBeGreaterThanOrEqual(88);
  expect(courtCreateLayout.actionsBottom).toBeLessThanOrEqual(courtCreateLayout.panelBottom + 1);
  await page.locator(".clients-map-courts-panel__back").click();
  await expect(page.locator(".clients-region-court-editor-screen")).toBeHidden();

  const selectedRegionLabel = await page.getByTestId("clients-region-trigger").first().innerText();
  await page.getByTestId("clients-region-trigger").first().click();
  await expect(page.locator(".clients-map-card .ui-dropdown__panel")).toBeVisible();
  const regionMenuLayout = await page.evaluate(() => {
    const readBox = (selector) => {
      const element = document.querySelector(selector);
      const box = element.getBoundingClientRect();
      return { x: box.x, y: box.y, right: box.right, bottom: box.bottom, width: box.width, height: box.height };
    };
    const list = document.querySelector(".clients-map-card .ui-select-list");

    return {
      panel: readBox(".clients-map-card .ui-dropdown__panel"),
      trigger: readBox(".clients-map-card [data-testid='clients-region-trigger']"),
      files: readBox(".clients-map-files-dock"),
      listClientHeight: list.clientHeight,
      listScrollHeight: list.scrollHeight,
      listOverflowY: getComputedStyle(list).overflowY
    };
  });
  expect(regionMenuLayout.panel.width).toBeLessThanOrEqual(regionMenuLayout.trigger.width + 4);
  expect(regionMenuLayout.panel.bottom).toBeLessThanOrEqual(regionMenuLayout.files.y + 1);
  expect(regionMenuLayout.listOverflowY).toBe("auto");
  expect(regionMenuLayout.listScrollHeight).toBeGreaterThan(regionMenuLayout.listClientHeight);
  await expect(page.getByTestId("clients-region-trigger").first()).toContainText(selectedRegionLabel.trim());
  await expect(page.locator(".clients-map-card--with-context")).toBeVisible();
  await expect(page.locator(".clients-map-courts-panel")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".clients-page__heading").click();

  const seededDocumentLabel = (await page.locator(".clients-documents-item__label").first().innerText()).trim();
  page.once("dialog", async (dialog) => {
    expect(dialog.type()).toBe("confirm");
    await dialog.accept();
  });
  await page.locator(".clients-documents-item", { hasText: seededDocumentLabel }).locator(".clients-documents-item__remove").click();
  await expect(page.locator(".clients-documents-item", { hasText: seededDocumentLabel })).toHaveCount(0);
  await expect(page.locator(".clients-documents-item")).toHaveCount(1);

  await page.evaluate(() => {
    window.__clientsRegionUploadAnimationSeen = false;
    const markUploadState = () => {
      if (document.querySelector(".clients-documents-item--uploading")) {
        window.__clientsRegionUploadAnimationSeen = true;
      }
    };
    const target = document.querySelector(".clients-map-files-dock");
    window.__clientsRegionUploadAnimationObserver?.disconnect?.();
    window.__clientsRegionUploadAnimationObserver = new MutationObserver(markUploadState);
    window.__clientsRegionUploadAnimationObserver.observe(target, {
      attributes: true,
      attributeFilter: ["class"],
      childList: true,
      subtree: true
    });
    markUploadState();
  });

  const [fileChooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.locator(".clients-map-files-dock__add").click()
  ]);
  await fileChooser.setFiles({
    name: "region-upload-check.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("region upload check")
  });

  const uploadedRegionDocument = page.locator(".clients-documents-item", { hasText: "region-upload-check.txt" });
  await expect.poll(
    () => page.evaluate(() => Boolean(window.__clientsRegionUploadAnimationSeen)),
    { timeout: 2000 }
  ).toBe(true);
  await page.evaluate(() => window.__clientsRegionUploadAnimationObserver?.disconnect?.());
  await expect(page.locator(".clients-map-files-dock")).toContainText("region-upload-check.txt");
  await expect(uploadedRegionDocument).not.toHaveClass(/clients-documents-item--uploading/, { timeout: 2000 });

  page.once("dialog", async (dialog) => {
    expect(dialog.type()).toBe("confirm");
    await dialog.accept();
  });
  await uploadedRegionDocument.locator(".clients-documents-item__remove").click();
  await expect(page.locator(".clients-documents-item", { hasText: "region-upload-check.txt" })).toHaveCount(0);

  await page.locator(".clients-map-card__canvas").click({ position: { x: 12, y: 12 } });
  await expect(page.locator(".clients-map-card--with-context")).toHaveCount(0);
  await expect(page.locator(".clients-map-courts-panel")).toBeHidden();
  await expect(page.locator(".clients-map-files-dock")).toBeHidden();
});
