import { Router } from 'express';
import { FoodController } from '../controllers/foodController';
import { authenticate } from '../middleware/auth';
import { apiLimiter, scanLimiter } from '../middleware/rateLimiter';
import { validateBarcode } from '../middleware/validators';

const router = Router();

// Apply authentication to all food routes
router.use(authenticate);

// Search foods
router.get('/search', apiLimiter, FoodController.search);

// Get food by barcode
router.get('/barcode/:code', scanLimiter, validateBarcode, FoodController.getByBarcode);

export default router;
