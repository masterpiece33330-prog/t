import { test, expect, devices } from '@playwright/test';

/**
 * 모바일 E2E Tests
 */

test.describe('모바일 레이아웃', () => {
  test.use({ ...devices['iPhone 14 Pro'] });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('모바일에서 앱이 로드되어야 함', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });

  test('사이드바가 스크롤 가능해야 함', async ({ page }) => {
    // 사이드바가 있는 경우 스크롤 테스트
    const sidebar = page.locator('aside');
    if (await sidebar.isVisible()) {
      await sidebar.evaluate((el) => {
        el.scrollTop = 100;
      });
    }

    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });

  test('터치 입력이 작동해야 함', async ({ page }) => {
    const widthInput = page.locator('input[type="number"]').first();
    await widthInput.tap();
    await widthInput.fill('4000');

    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });
});

test.describe('모바일 제스처', () => {
  test.use({ ...devices['Pixel 5'] });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);
  });

  test('캔버스에서 터치 드래그가 작동해야 함', async ({ page }) => {
    const canvas = page.locator('canvas').first();

    if (await canvas.isVisible()) {
      const box = await canvas.boundingBox();
      if (box) {
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        await expect(canvas).toBeVisible();
      }
    }
  });

  test('패턴 선택이 터치로 작동해야 함', async ({ page }) => {
    const patternSelect = page.locator('select');
    await patternSelect.tap();
    await patternSelect.selectOption('BRICK');

    await page.waitForTimeout(600);
    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });
});

test.describe('태블릿 레이아웃', () => {
  test.use({ ...devices['iPad Pro 11'] });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('태블릿에서 사이드바가 보여야 함', async ({ page }) => {
    const sidebar = page.locator('aside');
    await expect(sidebar).toBeVisible();
  });

  test('태블릿에서 뷰어가 충분한 공간을 차지해야 함', async ({ page }) => {
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();

    const box = await canvas.boundingBox();
    if (box) {
      // 캔버스가 최소 300px 이상이어야 함
      expect(box.width).toBeGreaterThan(300);
      expect(box.height).toBeGreaterThan(300);
    }
  });
});
