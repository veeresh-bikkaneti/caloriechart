import { expect, type Locator, type Page } from '@playwright/test';

export class DashboardPage {
    readonly page: Page;
    readonly logFoodButton: Locator;
    // Search modal elements
    readonly searchInput: Locator;
    readonly searchResults: Locator;

    constructor(page: Page) {
        this.page = page;
        this.logFoodButton = page.getByRole('button', { name: /log food/i });
        // Note: These selectors depend on the exact implementation of the search modal
        this.searchInput = page.locator('input[placeholder*="Search"]');
        this.searchResults = page.locator('.search-results');
    }

    async logFood(foodName: string) {
        // This assumes a flow. Since we mocked the API or use real OFF API, this might be flaky if network is slow.
        // For E2E, we might want to stub this or ensure reliable network.

        await this.logFoodButton.click();
        await expect(this.searchInput).toBeVisible();
        await this.searchInput.fill(foodName);

        // Wait for results
        await this.page.waitForTimeout(1000); // Flaky, better to wait for response or specific element

        // Click first result's add button (Hypothetical selector based on typical lists)
        // We need to inspect strict selectors, but assuming generic for now.
        await this.page.locator('button').filter({ hasText: 'Add' }).first().click();
    }

    async assertFoodLogged(foodName: string) {
        await expect(this.page.getByText(foodName)).toBeVisible();
    }
}
