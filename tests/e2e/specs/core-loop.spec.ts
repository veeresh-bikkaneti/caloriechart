import { test, expect } from '@playwright/test';
import { RegisterPage } from '../pages/RegisterPage';

// Barcode scanning needs a real camera and can't run headlessly, so this seeds
// a logged meal through the store directly (window.__store, DEV-only hook in
// main.tsx) instead of driving Scanner.tsx. That still exercises the real
// onboarding -> DayState -> Dashboard render path end to end.
test.describe('Core loop: onboarding -> log a meal -> dashboard reflects it', () => {
    test('registers, logs a meal, and sees updated macros on the dashboard', async ({ page }) => {
        const registerPage = new RegisterPage(page);
        await registerPage.goto();

        const email = `e2e_core_${Date.now()}@example.com`;
        await registerPage.register({
            name: 'Core Loop User',
            email,
            password: 'Password123!',
            age: 28,
            weight: 70,
            height: 175,
        });

        await expect(page).toHaveURL('/');

        await page.evaluate(() => {
            const today = new Date().toISOString().split('T')[0];
            const store = (window as unknown as { __store: { getState: () => any } }).__store;
            store.getState().addFoodToLog(today, {
                foodId: 'e2e-food-1',
                food: {
                    id: 'e2e-food-1',
                    name: 'Grilled Chicken Salad',
                    calories: 450,
                    macros: { protein: 40, carbs: 20, fat: 15 },
                    servingSize: '1 bowl',
                    qualityScore: 90,
                },
                quantity: 1,
                mealType: 'lunch',
            });
        });

        await expect(page.getByText('Grilled Chicken Salad')).toBeVisible();
        await expect(page.getByText(/450 kcal/)).toBeVisible();
    });
});
