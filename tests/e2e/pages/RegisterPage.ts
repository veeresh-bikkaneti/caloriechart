import { expect, type Locator, type Page } from '@playwright/test';

export class RegisterPage {
    readonly page: Page;
    readonly nameInput: Locator;
    readonly emailInput: Locator;
    readonly passwordInput: Locator;
    readonly ageInput: Locator;
    readonly weightInput: Locator;
    readonly heightInput: Locator;
    readonly submitButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.nameInput = page.locator('input[name="name"]');
        this.emailInput = page.locator('input[name="email"]');
        this.passwordInput = page.locator('input[name="password"]');
        this.ageInput = page.locator('input[name="age"]');
        this.weightInput = page.locator('input[name="weight"]');
        this.heightInput = page.locator('input[name="height"]');
        this.submitButton = page.getByRole('button', { name: /create account/i });
    }

    async goto() {
        await this.page.goto('/register');
    }

    async register(user: any) {
        await this.nameInput.fill(user.name);
        await this.emailInput.fill(user.email);
        await this.passwordInput.fill(user.password);
        await this.ageInput.fill(user.age.toString());
        await this.weightInput.fill(user.weight.toString());
        await this.heightInput.fill(user.height.toString());

        // Selects are tricky, assumed defaults or added specific locators if needed
        // For MVP, we stick to defaults or fill required inputs

        await this.submitButton.click();
    }
}
