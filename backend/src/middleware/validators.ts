import { body, param, query, ValidationChain } from 'express-validator';

export const validateRegister: ValidationChain[] = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Invalid email address'),
    body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain uppercase, lowercase, and number'),
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 255 })
        .withMessage('Name must be between 2 and 255 characters'),
];

export const validateLogin: ValidationChain[] = [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
];

export const validateBarcode: ValidationChain[] = [
    param('code')
        .trim()
        .matches(/^[0-9]{8,13}$/)
        .withMessage('Invalid barcode format'),
];

export const validateFoodLog: ValidationChain[] = [
    body('foodId').isUUID().withMessage('Invalid food ID'),
    body('date').isISO8601().withMessage('Invalid date format'),
    body('mealType')
        .isIn(['breakfast', 'lunch', 'dinner', 'snack'])
        .withMessage('Invalid meal type'),
    body('quantity')
        .isFloat({ min: 0.1, max: 100 })
        .withMessage('Quantity must be between 0.1 and 100'),
];

export const validateDateParam: ValidationChain[] = [
    param('date')
        .matches(/^\d{4}-\d{2}-\d{2}$/)
        .withMessage('Date must be in YYYY-MM-DD format'),
];
