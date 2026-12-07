import { expect, test } from "playwright/test";

test("a new skill is saved to the database and shows up across the app", async ({
  page,
}) => {
  await page.goto("/skills");
  await expect(
    page.getByText("No skills yet. Add the first one."),
  ).toBeVisible();

  await page.getByRole("link", { name: "New skill" }).click();
  await expect(page.getByRole("heading", { name: "New skill" })).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Rust");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Systems programming");
  await page.getByLabel(/Initial Score/).fill("40");
  await expect(page.getByText("Starts at Beginner")).toBeVisible();
  await page.getByRole("button", { name: "Save" }).click();

  // Lands on the new skill's page with the saved values and a derived score.
  await expect(page).toHaveURL(/\/skills\/\d+$/);
  await expect(page.getByRole("heading", { name: /Rust/ })).toBeVisible();
  await expect(page.getByText("Systems programming")).toBeVisible();
  await expect(page.getByText("Beginner", { exact: true })).toBeVisible();
  await expect(page.locator(".level .score")).toHaveText("40");
  await expect(
    page.getByText("No activities feed this skill yet."),
  ).toBeVisible();

  // The Skills list shows it, and it survives a reload (i.e. it was really persisted).
  await page.getByRole("link", { name: "Skills", exact: true }).click();
  await expect(page.getByRole("link", { name: "Rust" })).toBeVisible();
  await expect(page.getByText("0 activities")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "Rust" })).toBeVisible();
});
