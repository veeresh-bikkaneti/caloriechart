import axios from 'axios';
import pool from '../config/database';
import { calculateFoodGrade } from '../utils/foodQualityCalculator';
import config from '../config/config';

const OPEN_FOOD_FACTS_URL = config.external.openFoodFactsUrl;

interface FoodItem {
    id: string;
    barcode?: string;
    name: string;
    brand?: string;
    calories: number;
    macros: {
        protein: number;
        carbs: number;
        fat: number;
    };
    micros?: {
        fiber?: number;
        sugar?: number;
        sodium?: number;
    };
    servingSize: string;
    qualityScore: number;
    novaGroup?: number;
    additives?: string[];
    imageUrl?: string;
}

export class FoodService {
    /**
     * Search for foods by name (with caching)
     */
    static async searchFoods(query: string): Promise<FoodItem[]> {
        try {
            const response = await axios.get(`${OPEN_FOOD_FACTS_URL}/search`, {
                params: {
                    search_terms: query,
                    page_size: 20,
                    fields: 'code,product_name,brands,nutriments,serving_size,nutriscore_grade,nova_group,additives_tags,image_url',
                },
            });

            const products = response.data.products || [];
            return products.map((p: any) => this.mapProductToFoodItem(p));
        } catch (error) {
            console.error('Food search error:', error);
            return [];
        }
    }

    /**
     * Get food by barcode (with database caching)
     */
    static async getFoodByBarcode(barcode: string): Promise<FoodItem | null> {
        try {
            // Check cache first
            const cached = await pool.query('SELECT * FROM food_items WHERE barcode = $1', [barcode]);

            if (cached.rows.length > 0) {
                const row = cached.rows[0];
                return {
                    id: row.id,
                    barcode: row.barcode,
                    name: row.name,
                    brand: row.brand,
                    calories: parseFloat(row.calories),
                    macros: row.macros,
                    micros: row.micros,
                    servingSize: row.serving_size,
                    qualityScore: row.quality_score,
                    novaGroup: row.nova_group,
                    additives: row.additives,
                    imageUrl: row.image_url,
                };
            }

            // Fetch from API
            const response = await axios.get(`${OPEN_FOOD_FACTS_URL}/product/${barcode}`);

            if (response.data.status !== 1) {
                return null;
            }

            const product = response.data.product;
            const foodItem = this.mapProductToFoodItem(product);

            // Cache in database
            const result = await pool.query(
                `INSERT INTO food_items (barcode, name, brand, calories, macros, micros, serving_size, quality_score, nova_group, additives, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING id`,
                [
                    foodItem.barcode,
                    foodItem.name,
                    foodItem.brand,
                    foodItem.calories,
                    JSON.stringify(foodItem.macros),
                    JSON.stringify(foodItem.micros),
                    foodItem.servingSize,
                    foodItem.qualityScore,
                    foodItem.novaGroup,
                    JSON.stringify(foodItem.additives),
                    foodItem.imageUrl,
                ]
            );

            foodItem.id = result.rows[0].id;
            return foodItem;
        } catch (error) {
            console.error('Barcode lookup error:', error);
            return null;
        }
    }

    /**
     * Map Open Food Facts product to our FoodItem format
     */
    private static mapProductToFoodItem(product: any): FoodItem {
        const nutriments = product.nutriments || {};

        const macros = {
            protein: nutriments.proteins_100g || 0,
            carbs: nutriments.carbohydrates_100g || 0,
            fat: nutriments.fat_100g || 0,
        };

        const micros = {
            fiber: nutriments.fiber_100g,
            sugar: nutriments.sugars_100g,
            sodium: nutriments.sodium_100g,
        };

        const qualityScore = calculateFoodGrade(
            product.nutriscore_grade,
            product.nova_group,
            micros.sugar || 0,
            micros.sodium || 0,
            product.additives_tags?.length || 0
        );

        return {
            id: '', // Will be set after DB insert
            barcode: product.code,
            name: product.product_name || 'Unknown Product',
            brand: product.brands,
            calories: nutriments.energy_kcal_100g || nutriments['energy-kcal_100g'] || 0,
            macros,
            micros,
            servingSize: product.serving_size || '100g',
            qualityScore,
            novaGroup: product.nova_group,
            additives: product.additives_tags,
            imageUrl: product.image_url,
        };
    }
}
