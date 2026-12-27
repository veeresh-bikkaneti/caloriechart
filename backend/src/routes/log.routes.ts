import { Router } from 'express';
import { LogController } from '../controllers/logController';
import { authenticate } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';
import { validateFoodLog, validateDateParam } from '../middleware/validators';

const router = Router();

// Apply authentication to all log routes
router.use(authenticate);
router.use(apiLimiter);

// Log food entry
router.post('/', validateFoodLog, LogController.logFood);

// Get daily log
router.get('/:date', validateDateParam, LogController.getDailyLog);

// Delete log entry
router.delete('/:id', LogController.deleteLogEntry);

export default router;
