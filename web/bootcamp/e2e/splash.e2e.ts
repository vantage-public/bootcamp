import { expect, test, type Page } from "@playwright/test";

// The About splash: once per browser session, over the sign-in page, out of the way with Enter,
// "Open Bootcamp" or Esc, back from "About Bootcamp" under the sign-in form and in the avatar
// menu. Its only write is the demo sign-in's session, which the sign-out at the end ends.
const splashOf = (page: Page) => page.getByRole("dialog", { name: "Camping should be free." });

test("a new session opens on the splash, once, and the About links open it again", async ({ page }) => {
  await page.goto("/");
  const splash = splashOf(page);
  await expect(splash).toBeVisible();
  await expect(splash).toContainText("i want to have a full copy of basecamp");
  await expect(splash).toContainText("prompts from the person");
  await expect(splash).toContainText("lead agent + sub-agents");
  await expect(splash).toContainText("What each part took");
  await expect(splash.getByRole("link", { name: /Build your own/ })).toHaveAttribute("href", "https://vantage-ui.com/download/");
  await expect(splash.getByRole("link", { name: /Source/ })).toHaveAttribute("href", "https://github.com/vantage-public/bootcamp");
  await page.keyboard.press("Enter");
  await expect(splash).toBeHidden();

  await page.reload();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(splashOf(page)).toBeHidden();

  await page.getByRole("button", { name: "About Bootcamp" }).click();
  await expect(splashOf(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(splashOf(page)).toBeHidden();

  await page.getByLabel("Email").fill("ada@bootcamp.test");
  await page.getByLabel("Password").fill("bootcamp123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("menuitem", { name: "About Bootcamp" }).click();
  await expect(splashOf(page)).toBeVisible();
  await page.getByRole("button", { name: /Open Bootcamp/ }).click();
  await expect(splashOf(page)).toBeHidden();

  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByLabel("Email")).toBeVisible();
});
