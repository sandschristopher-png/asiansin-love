import { test, expect } from '@playwright/test';

test.describe('Meet in Asia Smoke Test Suite', () => {

  test('Landing Page loads with branding and call-to-actions', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Meet in Asia/i);
    await expect(page.locator('body')).toBeVisible();
  });

  test('Plus page displays tiers and the Plus heading', async ({ page }) => {
    await page.goto('/plus');
    await expect(page.getByRole('heading', { name: /plus/i }).first()).toBeVisible();
  });

  test('Login & Signup navigation works correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /sign in|log in/i })).toBeVisible();

    await page.goto('/signup');
    await expect(page.getByRole('button', { name: /create|sign up|join/i })).toBeVisible();
  });

  test('Standards, Terms, and Privacy pages load cleanly', async ({ page }) => {
    for (const path of ['/standards', '/terms', '/privacy']) {
      const response = await page.goto(path);
      expect(response?.status()).toBeLessThan(400);
      await expect(page.locator('body')).toBeVisible();
    }
  });

});
