import { test, expect } from '@playwright/test';

test.describe('API Tests', () => {
    const baseURL = 'http://localhost:5000';

    test('Health Check', async ({ request }) => {
        const response = await request.get(`${baseURL}/api/health`);
        expect(response.ok()).toBeTruthy();
        const body = await response.json();
        expect(body.status).toBe('ok');
    });

    test('Login API', async ({ request }) => {
        const response = await request.post(`${baseURL}/api/auth/login`, {
            data: {
                email: 'test@example.com',
                password: 'Password123!'
            }
        });

        expect(response.ok()).toBeTruthy();
        const body = await request.post(`${baseURL}/api/auth/login`, {
            data: {
                email: 'test@example.com',
                password: 'WrongPassword'
            }
        });
        expect(body.status()).toBe(401);
    });
});
