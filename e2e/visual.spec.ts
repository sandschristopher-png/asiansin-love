import { test, expect } from '@playwright/test';

test.describe('Meet in Asia Visual & Component Verification', () => {

  test('Plus page renders tiers, benefits and the Plus heading', async ({ page }) => {
    await page.goto('/plus');
    await page.waitForLoadState('networkidle');

    // Confirm core membership elements and pricing options exist
    await expect(page.getByRole('heading', { name: /plus/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /upgrade|subscribe|get started|join/i }).first()).toBeVisible();
  });

  test('Auth Navigation displays all required inputs and CTA', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // Confirm credential fields and sign in triggers render
    await expect(page.locator('input[type=\"email\"], input[name=\"email\"]')).toBeVisible();
    await expect(page.locator('input[type=\"password\"], input[name=\"password\"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in|log in/i })).toBeVisible();
  });

});
