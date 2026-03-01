import { test, expect } from '@playwright/test'

test.describe('List CRUD flow', () => {
  test.beforeEach(async ({ page }) => {
    // Register and login
    await page.goto('/register')
    const username = `test-${Date.now()}`
    await page.fill('[data-testid="register-username"] input', username)
    await page.fill('[data-testid="register-password"] input', 'password123')
    await page.fill('[data-testid="register-confirm-password"] input', 'password123')
    await page.click('[data-testid="register-submit"]')
    await page.waitForURL('/')
  })

  test('create list, add items, toggle, delete item, edit list, delete list', async ({ page }) => {
    // Create a new list
    await page.click('[data-testid="create-first-list-btn"]')
    await page.fill('[data-testid="create-list-name-input"] input', 'Test Groceries')
    await page.click('[data-testid="create-list-submit-btn"]')

    // Verify list was created
    await expect(page.getByText('Test Groceries')).toBeVisible()

    // Add an item
    const addInput = page.locator('[data-testid="add-item-input"] input').first()
    await addInput.fill('Milk')
    await addInput.press('Enter')
    await expect(page.getByText('Milk')).toBeVisible()

    // Add another item
    await addInput.fill('Bread')
    await addInput.press('Enter')
    await expect(page.getByText('Bread')).toBeVisible()

    // Toggle item completion
    const milkToggle = page.locator('[data-testid^="toggle-item-"]').first()
    await milkToggle.click()

    // Delete an item
    const deleteBtn = page.locator('[data-testid^="delete-item-"]').first()
    await deleteBtn.click()

    // Edit list name
    const editBtn = page.locator('[data-testid^="edit-list-"]').first()
    await editBtn.click()
    await page.fill('[data-testid="edit-list-name-input"] input', 'Updated Groceries')
    await page.click('[data-testid="edit-list-submit-btn"]')
    await expect(page.getByText('Updated Groceries')).toBeVisible()

    // Delete list
    page.on('dialog', (dialog) => dialog.accept())
    const deleteListBtn = page.locator('[data-testid^="delete-list-"]').first()
    await deleteListBtn.click()

    // Verify empty state
    await expect(page.getByText('No lists yet')).toBeVisible()
  })
})
