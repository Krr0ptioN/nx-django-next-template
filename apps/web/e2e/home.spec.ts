import { expect, test } from '@playwright/test';

test('redirects root to dashboard overview', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/dashboard\/orders$/);
  await expect(page.locator('main')).toBeVisible();
});
