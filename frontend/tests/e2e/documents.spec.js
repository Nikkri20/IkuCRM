const { test, expect } = require("@playwright/test");
const { completeMockLogin, goToClientsTab } = require("./helpers/workspace");

test("create-client documents draft can be uploaded and removed", async ({ page }) => {
  const uniqueSuffix = Date.now();
  await completeMockLogin(page);
  await goToClientsTab(page);

  await page.getByTestId("clients-add-button").click();

  const createClientModal = page.locator(".client-create-modal");
  await expect(createClientModal).toBeVisible();
  const documentsSection = createClientModal.locator(".client-create-modal__documents");
  const fileName = `e2e-document-${uniqueSuffix}.txt`;

  await page.getByTestId("create-client-document-add-button").click();
  await page.getByTestId("create-client-documents-input").setInputFiles({
    name: fileName,
    mimeType: "text/plain",
    buffer: Buffer.from("E2E client document")
  });

  const uploadedDocument = documentsSection.getByTestId("create-client-document-item").filter({ hasText: fileName }).first();
  await expect(uploadedDocument).toBeVisible();

  page.once("dialog", async (dialog) => {
    await dialog.accept();
  });
  await uploadedDocument.getByTestId("create-client-document-remove-button").click();
  await expect(uploadedDocument).toBeHidden();
});
