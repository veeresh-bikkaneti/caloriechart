import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import config from '../config/config';

export class AuthService {
    /**
     * Hash a password using bcrypt
     */
    static async hashPassword(password: string): Promise<string> {
        return bcrypt.hash(password, config.auth.bcryptRounds);
    }

    /**
     * Compare a plain password with a hash
     */
    static async comparePassword(password: string, hash: string): Promise<boolean> {
        return bcrypt.compare(password, hash);
    }

    /**
     * Generate a JWT token
     */
    static generateToken(userId: string, email: string): string {
        return jwt.sign(
            { userId, email },
            config.auth.jwtSecret,
            { expiresIn: config.auth.jwtExpiry }
        );
    }

    /**
     * Verify a JWT token
     */
    static verifyToken(token: string): { userId: string; email: string } | null {
        try {
            return jwt.verify(token, config.auth.jwtSecret) as { userId: string; email: string };
        } catch (error) {
            return null;
        }
    }
}

