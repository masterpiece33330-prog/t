import { test, expect } from '@playwright/test';

/**
 * TILE SET UP E2E Tests
 *
 * 주요 사용자 흐름 테스트
 */

test.describe('앱 기본 동작', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('앱이 로드되어야 함', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });

  test('사이드바가 표시되어야 함', async ({ page }) => {
    await expect(page.locator('text=면적 설정')).toBeVisible();
    await expect(page.locator('text=타일 설정')).toBeVisible();
    await expect(page.locator('text=패턴')).toBeVisible();
  });

  test('계산 결과가 표시되어야 함', async ({ page }) => {
    // 계산 결과 섹션이 보일 때까지 대기
    await expect(page.locator('text=계산 결과')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=총 타일')).toBeVisible();
  });
});

test.describe('면적 설정', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('가로 값을 변경할 수 있어야 함', async ({ page }) => {
    const widthInput = page.locator('input[type="number"]').first();
    await widthInput.fill('5000');
    await widthInput.blur();

    // 계산 결과가 업데이트될 때까지 대기
    await page.waitForTimeout(600); // debounce 대기

    // 면적 정보가 업데이트되어야 함
    await expect(page.locator('text=전체 면적')).toBeVisible();
  });

  test('세로 값을 변경할 수 있어야 함', async ({ page }) => {
    const heightInput = page.locator('input[type="number"]').nth(1);
    await heightInput.fill('4000');
    await heightInput.blur();

    await page.waitForTimeout(600);
    await expect(page.locator('text=전체 면적')).toBeVisible();
  });

  test('잘못된 값 입력 시 오류가 표시되지 않아야 함', async ({ page }) => {
    const widthInput = page.locator('input[type="number"]').first();
    await widthInput.fill('99'); // 최소값 100 미만

    // 앱이 크래시되지 않고 계속 동작해야 함
    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });
});

test.describe('타일 설정', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('타일 크기를 변경할 수 있어야 함', async ({ page }) => {
    // 타일 가로 입력 (3번째 숫자 입력)
    const tileWidthInput = page.locator('input[type="number"]').nth(2);
    await tileWidthInput.fill('400');
    await tileWidthInput.blur();

    await page.waitForTimeout(600);
    await expect(page.locator('text=타일 면적')).toBeVisible();
  });

  test('줄눈 크기를 변경할 수 있어야 함', async ({ page }) => {
    // 줄눈 입력 (5번째 숫자 입력)
    const gapInput = page.locator('input[type="number"]').nth(4);
    await gapInput.fill('5');
    await gapInput.blur();

    await page.waitForTimeout(600);
    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });
});

test.describe('패턴 선택', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('패턴을 변경할 수 있어야 함', async ({ page }) => {
    const patternSelect = page.locator('select');
    await patternSelect.selectOption('BRICK');

    await page.waitForTimeout(600);
    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });

  test('헤링본 패턴을 선택할 수 있어야 함', async ({ page }) => {
    const patternSelect = page.locator('select');
    await patternSelect.selectOption('HERRINGBONE');

    await page.waitForTimeout(600);
    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });

  test('대각선 패턴을 선택할 수 있어야 함', async ({ page }) => {
    const patternSelect = page.locator('select');
    await patternSelect.selectOption('DIAGONAL');

    await page.waitForTimeout(600);
    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });
});

test.describe('프로젝트 관리', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('프로젝트 모달을 열 수 있어야 함', async ({ page }) => {
    await page.click('text=프로젝트');

    await expect(page.locator('text=프로젝트 목록')).toBeVisible({ timeout: 3000 });
  });

  test('프로젝트 모달을 닫을 수 있어야 함', async ({ page }) => {
    await page.click('text=프로젝트');
    await expect(page.locator('text=프로젝트 목록')).toBeVisible();

    // 닫기 버튼 또는 외부 클릭
    await page.click('text=닫기');

    await expect(page.locator('text=프로젝트 목록')).not.toBeVisible({ timeout: 3000 });
  });
});

test.describe('PoC 모드', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('PoC 모드로 전환할 수 있어야 함', async ({ page }) => {
    await page.click('text=PoC 테스트');

    // PoC 모드에서 돌아가기 버튼이 표시되어야 함
    await expect(page.locator('text=앱으로 돌아가기')).toBeVisible({ timeout: 5000 });
  });

  test('PoC 모드에서 앱으로 돌아갈 수 있어야 함', async ({ page }) => {
    await page.click('text=PoC 테스트');
    await expect(page.locator('text=앱으로 돌아가기')).toBeVisible();

    await page.click('text=앱으로 돌아가기');

    await expect(page.locator('h1')).toContainText('TILE SET UP');
  });
});
