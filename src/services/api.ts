import axios, { type AxiosInstance, type AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

class ApiClient {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: API_BASE_URL,
            withCredentials: true, // Send cookies
            headers: {
                'Content-Type': 'application/json',
            },
        });

        // Response interceptor for error handling
        this.client.interceptors.response.use(
            (response) => response,
            (error: AxiosError) => {
                if (error.response?.status === 401) {
                    // Unauthorized - redirect to login
                    window.location.href = '/login';
                }
                return Promise.reject(error);
            }
        );
    }

    // Auth endpoints
    async register(data: {
        email: string;
        password: string;
        name?: string;
        age?: number;
        weight?: number;
        height?: number;
        gender?: string;
        activityLevel?: string;
        goal?: string;
    }) {
        const response = await this.client.post('/auth/register', data);
        return response.data;
    }

    async login(email: string, password: string) {
        const response = await this.client.post('/auth/login', { email, password });
        return response.data;
    }

    async logout() {
        const response = await this.client.post('/auth/logout');
        return response.data;
    }

    async me() {
        const response = await this.client.get('/auth/me');
        return response.data;
    }

    async updateProfile(data: any) {
        const response = await this.client.put('/auth/profile', data);
        return response.data;
    }

    // Food endpoints
    async searchFoods(query: string) {
        const response = await this.client.get('/food/search', { params: { q: query } });
        return response.data;
    }

    async getFoodByBarcode(barcode: string) {
        const response = await this.client.get(`/food/barcode/${barcode}`);
        return response.data;
    }

    // Log endpoints
    async logFood(data: {
        foodId: string;
        date: string;
        mealType: string;
        quantity: number;
    }) {
        const response = await this.client.post('/logs', data);
        return response.data;
    }

    async getDailyLog(date: string) {
        const response = await this.client.get(`/logs/${date}`);
        return response.data;
    }

    async deleteLogEntry(id: string) {
        const response = await this.client.delete(`/logs/${id}`);
        return response.data;
    }
}

export const apiClient = new ApiClient();
