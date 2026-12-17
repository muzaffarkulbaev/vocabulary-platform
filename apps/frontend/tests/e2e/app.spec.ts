import { expect, test } from '@playwright/test';

test('MSW happy path across workspace and training', async ({ page }) => {
  await page.goto('/w/33333333-3333-4333-8333-333333333333/dashboard');
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel('Email').fill('demo@example.com');
  await page.getByLabel('Пароль').fill('StrongPass123!');
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page.getByRole('heading', { name: /Workspaces/i })).toBeVisible();
  await expect(page).toHaveURL(/\/workspaces$/);
  await page.getByRole('button', { name: 'Открыть' }).first().click();
  await expect(page.getByRole('heading', { name: /Обзор workspace/i })).toBeVisible();
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await expect(page.getByRole('button', { name: 'Добавить workspace' })).toBeVisible();
  }

  await page.getByRole('link', { name: /Мои слова/i }).click();
  await expect(page.getByRole('heading', { name: /Мои слова/i })).toBeVisible();
  await page.getByRole('link', { name: /Тренировка/i }).click();
  await page.getByRole('button', { name: 'Начать' }).click();
  await expect(page.getByRole('heading', { name: 'Выбор игры' })).toBeVisible();
  await page.getByRole('button', { name: 'Memory' }).click();
  await expect(page.getByRole('heading', { name: 'Memory' })).toBeVisible();

  const cards = page.locator('main section > div.grid button');
  await expect(cards).toHaveCount(16);
  for (let index = 0; index < 16; index += 2) {
    await cards.nth(index).click();
    await cards.nth(index + 1).click();
  }

  await expect(page.getByRole('heading', { name: 'Memory завершена' })).toBeVisible();
  await page.getByRole('button', { name: 'К тренировкам' }).click();
  await expect(page.getByRole('heading', { name: 'Выбор игры' })).toBeVisible();
  await expect(page).toHaveURL(/\/train\/66666666-6666-4666-8666-666666666666$/);

  await page.getByRole('button', { name: 'Quiz' }).click();
  await expect(page.getByText('Правильных: 0')).toBeVisible();
  await page
    .getByRole('button', { name: /definition \d+/ })
    .first()
    .click();
  await expect(page.getByText('Правильных: 1')).toBeVisible();
});

test('admin is read-only with admin permission', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('admin@example.com');
  await page.getByLabel('Пароль').fill('StrongPass123!');
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
  await expect(page.getByText(/Пароли и refresh sessions/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /delete/i })).toHaveCount(0);
});
