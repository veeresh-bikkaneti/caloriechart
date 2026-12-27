import { expect, type Locator, type Page } from '@playwright/test';

export class LoginPage {
    readonly page: Page;
    readonly emailInput: Locator;
    readonly passwordInput: Locator;
    readonly loginButton: Locator;
    readonly registerLink: Locator;

    constructor(page: Page) {
        this.page = page;
        this.emailInput = page.locator('input[type="email"]');
        this.passwordInput = page.locator('input[type="password"]');
        this.loginButton = page.getByRole('button', { name: /sign in/i });
        this.registerLink = page.getByRole('link', { name: /create an account/i });
    }

    async goto() {
        await this.page.goto('/login');
    }

    async login(email: string, pass: string) {
        await this.emailInput.fill(email);
        await this.passwordInput.fill(pass);
        await this.loginButton.click();
    }

    async assertLoggedIn() {
        await expect(this.page).toHaveURL('/');
        // Check for a common dashboard element
        await expect(this.page.getByText("Today's Progress")).toBeVisible();
    }
}
