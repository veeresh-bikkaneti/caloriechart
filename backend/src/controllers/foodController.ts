import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { FoodService } from '../services/foodService';

export class FoodController {
    /**
     * Search foods by name
     */
    static async search(req: Request, res: Response) {
        try {
            const { q } = req.query;

            if (!q || typeof q !== 'string') {
                return res.status(400).json({ error: 'Query parameter required' });
            }

            const foods = await FoodService.searchFoods(q);
            res.json({ foods });
        } catch (error) {
            console.error('Food search error:', error);
            res.status(500).json({ error: 'Search failed' });
        }
    }

    /**
     * Get food by barcode
     */
    static async getByBarcode(req: Request, res: Response) {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { code } = req.params;
            const food = await FoodService.getFoodByBarcode(code);

            if (!food) {
                return res.status(404).json({ error: 'Product not found' });
            }

            res.json({ food });
        } catch (error) {
            console.error('Barcode lookup error:', error);
            res.status(500).json({ error: 'Lookup failed' });
        }
    }
}
