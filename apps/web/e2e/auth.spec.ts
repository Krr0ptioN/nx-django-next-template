import { expect, test } from '@playwright/test';

test('signs in with seeded user and signs out', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill('demo.user');
  await page.getByLabel('Password').fill('E2e-Demo-Password-2026!');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByText('Signed in as demo.user')).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
});

test('registers a new account', async ({ page }) => {
  const uniqueUser = `e2e-${Date.now()}`;
  await page.goto('/register');
  await page.getByLabel('Username').fill(uniqueUser);
  await page.getByLabel('Email').fill(`${uniqueUser}@example.com`);
  await page.getByLabel('Password').fill('Strong-Password-2026!');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByText(`Signed in as ${uniqueUser}`)).toBeVisible();
});
