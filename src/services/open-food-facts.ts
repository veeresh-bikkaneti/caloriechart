import type { FoodItem } from "../types";
import { calculateFoodGrade } from "../lib/food-quality";

const API_BASE = import.meta.env.VITE_OFF_API_URL || "https://world.openfoodfacts.org/api/v2";

interface OFFProduct {
    code: string;
    product_name: string;
    brands: string;
    nutriments: {
        "energy-kcal_100g": number;
        proteins_100g: number;
        carbohydrates_100g: number;
        fat_100g: number;
        fiber_100g?: number;
        sugars_100g?: number;
        sodium_100g?: number;
    };
    nutriscore_grade?: string;
    nova_group?: number;
    additives_n?: number;
    image_url?: string;
    serving_size?: string;
}

export async function searchProducts(query: string): Promise<FoodItem[]> {
    const response = await fetch(
        `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
            query
        )}&search_simple=1&action=process&json=1&page_size=20`
    );

    if (!response.ok) throw new Error("Failed to search products");

    const data = await response.json();
    return data.products.map(mapOFFProductToFoodItem);
}

export async function getProductByBarcode(barcode: string): Promise<FoodItem | null> {
    const response = await fetch(`${API_BASE}/product/${barcode}.json`);

    if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error("Failed to fetch product");
    }

    const data = await response.json();
    if (!data.product) return null;

    return mapOFFProductToFoodItem(data.product);
}

function mapOFFProductToFoodItem(product: OFFProduct): FoodItem {
    const qualityScore = calculateFoodGrade(
        product.nutriscore_grade,
        product.nova_group,
        product.nutriments.sugars_100g,
        product.nutriments.sodium_100g,
        product.additives_n
    );

    return {
        id: product.code,
        name: product.product_name || "Unknown Product",
        brand: product.brands,
        calories: product.nutriments["energy-kcal_100g"] || 0,
        macros: {
            protein: product.nutriments.proteins_100g || 0,
            carbs: product.nutriments.carbohydrates_100g || 0,
            fat: product.nutriments.fat_100g || 0,
        },
        micros: {
            fiber: product.nutriments.fiber_100g,
            sugar: product.nutriments.sugars_100g,
            sodium: product.nutriments.sodium_100g,
        },
        servingSize: product.serving_size || "100g",
        qualityScore,
        image: product.image_url,
        barcode: product.code,
        novaGroup: product.nova_group,
    };
}
