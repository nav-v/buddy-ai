import { expect, test } from "@playwright/test";

test("three-pane layout and buddy panel behavior", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Skills")).toBeVisible();
  await expect(page.getByText("Threads")).toBeVisible();
  await expect(page.getByText("Reasoning")).toBeVisible();
  await expect(page.getByText("Search")).toBeVisible();
  await expect(page.getByText("Latest from Buddy")).toBeVisible();
});
