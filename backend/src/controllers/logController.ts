import { Response } from 'express';
import { validationResult } from 'express-validator';
import pool from '../config/database';
import { AuthRequest } from '../middleware/auth';

export class LogController {
    /**
     * Log a food entry
     */
    static async logFood(req: AuthRequest, res: Response) {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const userId = req.user!.userId;
            const { foodId, date, mealType, quantity } = req.body;

            const result = await pool.query(
                `INSERT INTO food_logs (user_id, food_item_id, date, meal_type, quantity)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
                [userId, foodId, date, mealType, quantity]
            );

            // Create/update daily log
            await pool.query(
                `INSERT INTO daily_logs (user_id, date)
         VALUES ($1, $2)
         ON CONFLICT (user_id, date) DO NOTHING`,
                [userId, date]
            );

            res.status(201).json({ log: result.rows[0] });
        } catch (error) {
            console.error('Log food error:', error);
            res.status(500).json({ error: 'Failed to log food' });
        }
    }

    /**
     * Get daily log
     */
    static async getDailyLog(req: AuthRequest, res: Response) {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const userId = req.user!.userId;
            const { date } = req.params;

            // Get food logs with food item details
            const foodLogs = await pool.query(
                `SELECT 
          fl.id, fl.date, fl.meal_type, fl.quantity,
          fi.id as food_id, fi.name, fi.brand, fi.calories, fi.macros, fi.micros, 
          fi.serving_size, fi.quality_score, fi.image_url
         FROM food_logs fl
         JOIN food_items fi ON fl.food_item_id = fi.id
         WHERE fl.user_id = $1 AND fl.date = $2
         ORDER BY fl.created_at`,
                [userId, date]
            );

            // Get daily log info
            const dailyLog = await pool.query(
                'SELECT water_intake, weight, notes FROM daily_logs WHERE user_id = $1 AND date = $2',
                [userId, date]
            );

            res.json({
                date,
                entries: foodLogs.rows,
                waterIntake: dailyLog.rows[0]?.water_intake || 0,
                weight: dailyLog.rows[0]?.weight,
                notes: dailyLog.rows[0]?.notes,
            });
        } catch (error) {
            console.error('Get daily log error:', error);
            res.status(500).json({ error: 'Failed to get daily log' });
        }
    }

    /**
     * Delete food log entry
     */
    static async deleteLogEntry(req: AuthRequest, res: Response) {
        try {
            const userId = req.user!.userId;
            const { id } = req.params;

            const result = await pool.query(
                'DELETE FROM food_logs WHERE id = $1 AND user_id = $2 RETURNING *',
                [id, userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Log entry not found' });
            }

            res.json({ message: 'Log entry deleted' });
        } catch (error) {
            console.error('Delete log error:', error);
            res.status(500).json({ error: 'Failed to delete log entry' });
        }
    }
}
