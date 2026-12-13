import { test, expect } from '@playwright/test';

test.describe('CommandPalette Mouse Interactions', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
  });

  test('should preserve node selection when setting an icon via mouse click', async ({ page }) => {
    const rootNode = page.locator('.mindmap-node[data-id="root"]');
    await rootNode.click();
    await expect(rootNode).toHaveAttribute('data-selected', 'true');

    await page.keyboard.press('m');
    const palette = page.locator('.command-palette');
    await expect(palette).toBeVisible();

    await palette.locator('li', { hasText: '> Icon' }).click();
    await expect(palette).toBeVisible();
    await expect(rootNode).toHaveAttribute('data-selected', 'true');

    await palette.locator('li', { hasText: 'Good' }).click();
    await expect(palette).toBeHidden();
    await expect(rootNode).toHaveAttribute('data-selected', 'true');
    await expect(rootNode.locator('svg')).toHaveCount(1);
  });

  test('should select searched node when clicking search result', async ({ page }) => {
    const rootNode = page.locator('.mindmap-node[data-id="root"]');
    const child2Node = page.locator('.mindmap-node').filter({ hasText: 'Child 2' }).first();

    await rootNode.click();
    await expect(rootNode).toHaveAttribute('data-selected', 'true');

    await page.keyboard.press('m');
    const palette = page.locator('.command-palette');
    await expect(palette).toBeVisible();

    await palette.locator('li', { hasText: '> Search Nodes' }).click();
    await expect(palette).toBeVisible();

    const input = palette.locator('input');
    await input.fill('Child 2');

    await palette.locator('li', { hasText: 'Child 2' }).first().click();
    await expect(palette).toBeHidden();
    await expect(child2Node).toHaveAttribute('data-selected', 'true');
  });

  test('should preserve node selection when closing palette by clicking overlay', async ({
    page,
  }) => {
    const child1Node = page.locator('.mindmap-node').filter({ hasText: 'Child 1' }).first();
    await child1Node.click();
    await expect(child1Node).toHaveAttribute('data-selected', 'true');

    await page.keyboard.press('m');
    const palette = page.locator('.command-palette');
    await expect(palette).toBeVisible();

    const overlay = palette.locator('xpath=preceding-sibling::div[1]');
    await overlay.click({ position: { x: 200, y: 600 } });

    await expect(palette).toBeHidden();
    await expect(child1Node).toHaveAttribute('data-selected', 'true');
  });
});
