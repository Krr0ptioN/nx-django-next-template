import { expect, test } from '@playwright/test';

test('login page renders via /login alias', async ({ page }) => {
  await page.goto('/login');
  await expect(page).toHaveURL(/\/pages\/auth\/login$/);
  await expect(page.locator('form')).toBeVisible();
});

test('register page renders via /register alias', async ({ page }) => {
  await page.goto('/register');
  await expect(page).toHaveURL(/\/pages\/auth\/register$/);
  await expect(page.locator('form')).toBeVisible();
});
