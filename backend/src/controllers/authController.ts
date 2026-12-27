import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import pool from '../config/database';
import { AuthService } from '../services/authService';
import { calculateBMR, calculateTDEE, calculateMacros } from '../utils/nutritionCalculator';

export class AuthController {
    /**
     * Register a new user
     */
    static async register(req: Request, res: Response) {
        try {
            // Validate request
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email, password, name, age, weight, height, gender, activityLevel, goal } = req.body;

            // Check if user exists
            const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
            if (existingUser.rows.length > 0) {
                return res.status(409).json({ error: 'Email already registered' });
            }

            // Hash password
            const passwordHash = await AuthService.hashPassword(password);

            // Calculate TDEE and macros if profile data provided
            let tdee = null;
            let macroTargets = null;
            if (age && weight && height && gender && activityLevel && goal) {
                const bmr = calculateBMR(weight, height, age, gender);
                tdee = calculateTDEE(bmr, activityLevel);
                macroTargets = calculateMacros(tdee, goal);
            }

            // Create user
            const result = await pool.query(
                `INSERT INTO users (email, password_hash, name, age, weight, height, gender, activity_level, goal, tdee, macro_targets)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING id, email, name, created_at`,
                [email, passwordHash, name, age, weight, height, gender, activityLevel, goal, tdee, JSON.stringify(macroTargets)]
            );

            const user = result.rows[0];

            // Generate JWT
            const token = AuthService.generateToken(user.id, user.email);

            // Set cookie
            res.cookie('jwt', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
            });

            // Log audit
            await pool.query(
                'INSERT INTO audit_logs (user_id, action, ip_address, user_agent) VALUES ($1, $2, $3, $4)',
                [user.id, 'register', req.ip, req.get('user-agent')]
            );

            res.status(201).json({
                id: user.id,
                email: user.email,
                name,
                age,
                weight,
                height,
                gender,
                activityLevel,
                goal,
                tdee,
                macroTargets
            });
        } catch (error) {
            console.error('Registration error:', error);
            res.status(500).json({ error: 'Registration failed' });
        }
    }

    /**
     * Login user
     */
    static async login(req: Request, res: Response) {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email, password } = req.body;

            // Find user
            const result = await pool.query(
                'SELECT id, email, password_hash, name FROM users WHERE email = $1',
                [email]
            );

            if (result.rows.length === 0) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            const user = result.rows[0];

            // Verify password
            const isValid = await AuthService.comparePassword(password, user.password_hash);
            if (!isValid) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Update last login
            await pool.query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);

            // Generate JWT
            const token = AuthService.generateToken(user.id, user.email);

            // Set cookie
            res.cookie('jwt', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });

            // Log audit
            await pool.query(
                'INSERT INTO audit_logs (user_id, action, ip_address, user_agent) VALUES ($1, $2, $3, $4)',
                [user.id, 'login', req.ip, req.get('user-agent')]
            );

            // Fetch complete user profile
            const profileResult = await pool.query(
                'SELECT id, email, name, age, weight, height, gender, activity_level, goal, tdee, macro_targets FROM users WHERE id = $1',
                [user.id]
            );

            const userProfile = profileResult.rows[0];

            res.json({
                id: userProfile.id,
                email: userProfile.email,
                name: userProfile.name,
                age: userProfile.age,
                weight: userProfile.weight,
                height: userProfile.height,
                gender: userProfile.gender,
                activityLevel: userProfile.activity_level,
                goal: userProfile.goal,
                tdee: userProfile.tdee,
                macroTargets: userProfile.macro_targets
            });
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ error: 'Login failed' });
        }
    }

    /**
     * Logout user
     */
    static async logout(req: Request, res: Response) {
        res.clearCookie('jwt');
        res.json({ message: 'Logged out successfully' });
    }

    /**
     * Get current user
     */
    static async me(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.userId;

            const result = await pool.query(
                `SELECT id, email, name, age, weight, height, gender, activity_level, goal, tdee, macro_targets
         FROM users WHERE id = $1`,
                [userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({ user: result.rows[0] });
        } catch (error) {
            console.error('Get user error:', error);
            res.status(500).json({ error: 'Failed to get user' });
        }
    }

    /**
     * Update user profile
     */
    static async updateProfile(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.userId;
            const { name, age, weight, height, gender, activityLevel, goal } = req.body;

            // Calculate TDEE and macros if profile data provided
            let tdee = null;
            let macroTargets = null;
            if (age && weight && height && gender && activityLevel && goal) {
                const bmr = calculateBMR(weight, height, age, gender);
                tdee = calculateTDEE(bmr, activityLevel);
                macroTargets = calculateMacros(tdee, goal);
            }

            // Update user
            const result = await pool.query(
                `UPDATE users 
                 SET name = COALESCE($1, name),
                     age = COALESCE($2, age),
                     weight = COALESCE($3, weight),
                     height = COALESCE($4, height),
                     gender = COALESCE($5, gender),
                     activity_level = COALESCE($6, activity_level),
                     goal = COALESCE($7, goal),
                     tdee = COALESCE($8, tdee),
                     macro_targets = COALESCE($9, macro_targets)
                 WHERE id = $10
                 RETURNING id, email, name, age, weight, height, gender, activity_level, goal, tdee, macro_targets`,
                [name, age, weight, height, gender, activityLevel, goal, tdee, macroTargets ? JSON.stringify(macroTargets) : null, userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({ user: result.rows[0] });
        } catch (error) {
            console.error('Update profile error:', error);
            res.status(500).json({ error: 'Failed to update profile' });
        }
    }
}
