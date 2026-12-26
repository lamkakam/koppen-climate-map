import { expect, test } from '@playwright/test';

test.use({
  launchOptions: { args: ['--disable-gpu', '--disable-software-rasterizer'] },
});

test('explains why the map is blank when the browser has no WebGL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /acknowledge data license notice/i }).click();

  await expect(page.getByRole('alert')).toContainText(/WebGL is unavailable/i);
});
