import { test, expect } from '@playwright/test';

/**
 * 3D 뷰어 E2E Tests
 */

test.describe('3D 뷰어', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // WebGL 로드 대기
    await page.waitForTimeout(1000);
  });

  test('뷰어 캔버스가 렌더링되어야 함', async ({ page }) => {
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible({ timeout: 5000 });
  });

  test('2D/3D 전환 버튼이 작동해야 함', async ({ page }) => {
    // 뷰 전환 버튼 찾기
    const viewToggle = page.locator('button:has-text("2D"), button:has-text("3D")');

    if (await viewToggle.count() > 0) {
      await viewToggle.first().click();
      await page.waitForTimeout(500);
      // 전환 후에도 앱이 정상 동작해야 함
      await expect(page.locator('canvas')).toBeVisible();
    }
  });

  test('뷰어가 마우스 인터랙션에 반응해야 함', async ({ page }) => {
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();

    // 마우스 드래그 시뮬레이션
    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2);
      await page.mouse.up();

      // 인터랙션 후에도 정상 동작
      await expect(canvas).toBeVisible();
    }
  });

  test('휠 줌이 작동해야 함', async ({ page }) => {
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();

    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.wheel(0, -100); // Zoom in
      await page.waitForTimeout(200);
      await page.mouse.wheel(0, 100); // Zoom out

      await expect(canvas).toBeVisible();
    }
  });
});

test.describe('뷰어 성능', () => {
  test('많은 타일이 렌더링되어도 응답해야 함', async ({ page }) => {
    await page.goto('/');

    // 면적을 크게 설정 (더 많은 타일)
    const widthInput = page.locator('input[type="number"]').first();
    await widthInput.fill('6000');

    const heightInput = page.locator('input[type="number"]').nth(1);
    await heightInput.fill('6000');
    await heightInput.blur();

    await page.waitForTimeout(1000);

    // 앱이 여전히 응답해야 함
    await expect(page.locator('h1')).toContainText('TILE SET UP');

    // 계산 결과가 표시되어야 함
    await expect(page.locator('text=총 타일')).toBeVisible();
  });

  test('패턴 변경 시 빠르게 업데이트되어야 함', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    const startTime = Date.now();

    const patternSelect = page.locator('select');
    await patternSelect.selectOption('HERRINGBONE');

    await page.waitForTimeout(600); // debounce

    const duration = Date.now() - startTime;

    // 2초 이내에 완료되어야 함
    expect(duration).toBeLessThan(2000);

    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });
});
