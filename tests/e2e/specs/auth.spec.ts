import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';

test.describe('Authentication', () => {

    test('should register a new user', async ({ page }) => {
        const registerPage = new RegisterPage(page);
        const loginPage = new LoginPage(page);

        await registerPage.goto();

        // Unique user each time
        const email = `e2e_${Date.now()}@example.com`;
        const user = {
            name: 'E2E User',
            email,
            password: 'Password123!',
            age: 25,
            weight: 70,
            height: 175
        };

        await registerPage.register(user);

        // After registration, we should be redirected to dashboard (or login depending on flow)
        // Assuming auto-login or redirect to dashboard:
        await expect(page).toHaveURL('/');
    });

    test('should login with existing user', async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();

        // Using the seeded test user
        await loginPage.login('test@example.com', 'Password123!');
        await loginPage.assertLoggedIn();
    });
});
