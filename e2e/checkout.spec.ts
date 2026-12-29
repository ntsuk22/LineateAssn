import { expect, test } from '@playwright/test';

test('a customer fills the cart, places an order and cancels it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Ceramic Mug to cart' }).click();
  await page.getByRole('button', { name: 'Add Notebook to cart' }).click();
  await page.getByRole('link', { name: 'Cart (2)' }).click();

  const summary = page.getByRole('region', { name: 'Order summary' });
  await page.getByRole('button', { name: 'Increase quantity of Ceramic Mug' }).click();
  // 2 × $12.99 + $8.99 = $34.97, plus $5.00 shipping
  await expect(summary).toContainText('$34.97');
  await expect(summary).toContainText('$39.97');

  await page.getByRole('button', { name: 'Remove Notebook' }).click();
  await expect(summary).toContainText('$30.98');

  await page.getByRole('link', { name: 'Checkout' }).click();
  await page.getByLabel('Full name').fill('Test Customer');
  await page.getByLabel('Email').fill('customer@example.com');
  await page.getByLabel('Shipping address').fill('1 Test Street');
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('link', { name: 'Cart (0)' })).toBeVisible();

  // After a reload everything comes from the database.
  await page.reload();
  await expect(page.getByRole('status')).toHaveText('Waiting for payment');
  await expect(page.getByText('2 × $12.99')).toBeVisible();
  await expect(summary).toContainText('$30.98');

  // Also returns the mugs to stock, so the test can run any number of times.
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.getByRole('status')).toHaveText('Cancelled');
});
