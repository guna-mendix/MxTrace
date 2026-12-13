import { expect, test } from "@playwright/test";
import sample from "../examples/orders.json" with { type: "json" };
test("import a file and pasted update, compare sanitized values and ignore a field", async ({
  page,
}) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Import JSON" });
  const submit = page.getByRole("button", { name: "Import trace" });
  await open.click();
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("Choose");
  await page
    .getByLabel("JSON file", { exact: true })
    .setInputFiles({
      name: "large.json",
      mimeType: "application/json",
      buffer: Buffer.alloc(2097153),
    });
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("2 MiB");
  await page
    .getByLabel("JSON file", { exact: true })
    .setInputFiles("examples/orders.json");
  await submit.click();
  await open.click();
  const paste = page.getByLabel("Paste JSON");
  await paste.fill("{");
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("Invalid JSON");
  const updated = structuredClone(sample);
  updated.request.body.quantity = 7;
  updated.request.headers.Authorization = "private";
  updated.response.status = 409;
  await paste.fill(JSON.stringify(updated));
  await submit.click();
  await page.getByRole("button", { name: "Compare" }).click();
  await page.getByLabel("Before").selectOption("1");
  await page.getByLabel("After").selectOption("0");
  await expect(page.getByRole("status")).toHaveText("2 changes");
  const quantity = page
    .locator("section")
    .filter({ hasText: "/request/body/quantity" })
    .last();
  await expect(quantity.locator("pre")).toHaveText(["3", "7"]);
  await page.getByLabel(/Ignore fields/).fill("quantity");
  await expect(page.getByRole("status")).toHaveText("1 change");
  await expect(
    page.getByText("/response/status", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText("private");
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.reload();
  await expect(page.getByText(/Imported/)).toHaveCount(0);
});
