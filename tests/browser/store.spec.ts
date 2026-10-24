import { test, expect } from "@playwright/test";
const photo = "public/images/watercolor-portrait.webp";
test("desktop: customize, validate, preview privately, FAQs, and policies", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Their personality.",
  );
  await page
    .getByRole("button", { name: "Royal Portrait", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Royal Portrait", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByLabel("Your email", { exact: true })
    .fill("owner@example.com");
  await page.locator('input[name="consent"]').check();
  await page.getByRole("button", { name: /Create my pet/ }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Add a photo" }),
  ).toBeVisible();
  await page
    .getByLabel("Upload your pet’s photo", { exact: true })
    .setInputFiles(photo);
  await expect(page.getByAltText("Your uploaded pet photo")).toBeVisible();
  await page.getByLabel("Their name").fill("Charlie");
  await page.getByRole("button", { name: /Anything we should know/ }).click();
  await page
    .getByLabel("Special instructions")
    .fill("Please keep his little white patch.");
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/orders")) requests.push(r.url());
  });
  await page.getByRole("button", { name: /Create my pet/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("owner@example.com");
  await expect(page.getByRole("dialog")).toContainText("Royal Portrait");
  await expect(page.getByRole("dialog")).toContainText(
    "no payment will be taken",
  );
  expect(requests).toHaveLength(0);
  await page.getByRole("button", { name: "Keep personalizing" }).click();
  await page
    .locator("summary")
    .filter({ hasText: "What makes a great pet photo?" })
    .click();
  await expect(
    page.getByText("A clear photo taken", { exact: false }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Privacy policy", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your privacy matters.",
  );
  expect(errors).toEqual([]);
});
test("mobile: canvas shipping validation, file removal, and no horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: /Canvas \+ Digital/ }).click();
  await expect(
    page.getByLabel("Street address", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cartoon", exact: true }).click();
  await page
    .getByLabel("Upload your pet’s photo", { exact: true })
    .setInputFiles(photo);
  await page.getByRole("button", { name: "Remove photo" }).click();
  await expect(page.getByAltText("Your uploaded pet photo")).toHaveCount(0);
  await page
    .getByLabel("Upload your pet’s photo", { exact: true })
    .setInputFiles(photo);
  await page
    .getByLabel("Your email", { exact: true })
    .fill("canvas@example.com");
  await page.locator('input[name="consent"]').check();
  await page.getByRole("button", { name: /Create my pet/ }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByLabel("Full name", { exact: true }).fill("Alex Smith");
  await page.getByLabel("Street address", { exact: true }).fill("123 Oak St");
  await page.getByLabel("City", { exact: true }).fill("Austin");
  await page.getByLabel("State", { exact: true }).fill("TX");
  await page.getByLabel("ZIP code", { exact: true }).fill("78701");
  await page.getByRole("button", { name: /Create my pet/ }).click();
  await expect(page.getByRole("dialog")).toContainText("$59.99");
  await expect(page.getByRole("dialog")).toContainText("123 Oak St");
  await expect(page.getByRole("dialog")).toContainText("Cartoon");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("private endpoints fail closed; success URLs cannot mark an order paid", async ({
  request,
  page,
}) => {
  expect(
    (
      await request.post("/api/orders", {
        headers: { Origin: "http://evil.test" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/orders", {
        headers: { Origin: "http://localhost:3000" },
      })
    ).status(),
  ).toBe(503);
  expect(
    (
      await request.patch(
        "/api/admin/orders/a18f3b8e-679a-4e72-b52a-87ebdc0f608d",
      )
    ).status(),
  ).toBe(401);
  expect((await request.get("/api/cron/cleanup")).status()).toBe(401);
  const response = await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  expect(response?.status()).toBe(200);
  await page.goto(
    "/thank-you?order=a18f3b8e-679a-4e72-b52a-87ebdc0f608d&paid=true",
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Let’s find your order.",
  );
});
