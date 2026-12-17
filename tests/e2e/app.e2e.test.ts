import { test, expect } from '@playwright/test';

test.describe('NodeVac E2E Tests', () => {
  test('should display main window', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await expect(page).toHaveTitle(/NodeVac/);
  });

  test('should navigate to scanner', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.click('text=Scanner');
    await expect(page.locator('h1')).toContainText('Scanner');
  });
});