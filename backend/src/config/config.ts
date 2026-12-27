import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Configuration validation and type-safe access
 * Throws error if required environment variables are missing
 */
class Config {
    // Server
    public readonly server = {
        port: this.getNumber('PORT', 5000),
        nodeEnv: this.getString('NODE_ENV', 'development'),
    };

    // Database
    public readonly database = {
        url: this.getRequiredString('DATABASE_URL'),
        poolMin: this.getNumber('DATABASE_POOL_MIN', 2),
        poolMax: this.getNumber('DATABASE_POOL_MAX', 10),
    };

    // Redis (optional)
    public readonly redis = {
        url: this.getString('REDIS_URL', 'redis://localhost:6379'),
    };

    // Authentication
    public readonly auth = {
        jwtSecret: this.getRequiredString('JWT_SECRET'),
        jwtExpiry: this.getString('JWT_EXPIRY', '7d'),
        bcryptRounds: this.getNumber('BCRYPT_ROUNDS', 12),
    };

    // External APIs
    public readonly external = {
        openFoodFactsUrl: this.getString(
            'OPEN_FOOD_FACTS_URL',
            'https://world.openfoodfacts.org/api/v2'
        ),
    };

    // Security
    public readonly security = {
        corsOrigin: this.getString('CORS_ORIGIN', 'http://localhost:5173'),
        rateLimitWindowMs: this.getNumber('RATE_LIMIT_WINDOW_MS', 900000), // 15 minutes
        rateLimitMaxRequests: this.getNumber('RATE_LIMIT_MAX_REQUESTS', 100),
    };

    /**
     * Get a required string environment variable
     * Throws error if not found
     */
    private getRequiredString(key: string): string {
        const value = process.env[key];
        if (!value) {
            throw new Error(
                `Missing required environment variable: ${key}\n` +
                `Please set ${key} in your .env file or environment variables.`
            );
        }
        return value;
    }

    /**
     * Get an optional string environment variable with default
     */
    private getString(key: string, defaultValue: string): string {
        return process.env[key] || defaultValue;
    }

    /**
     * Get a number environment variable with default
     * Throws error if value is not a valid number
     */
    private getNumber(key: string, defaultValue: number): number {
        const value = process.env[key];
        if (!value) {
            return defaultValue;
        }
        const parsed = parseInt(value, 10);
        if (isNaN(parsed)) {
            throw new Error(
                `Environment variable ${key} must be a valid number, got: ${value}`
            );
        }
        return parsed;
    }

    /**
     * Validate that JWT_SECRET is strong in production
     */
    private validateJwtSecret(): void {
        if (this.server.nodeEnv === 'production') {
            const secret = this.auth.jwtSecret;
            if (
                secret === 'CHANGE_THIS_TO_A_STRONG_SECRET_IN_PRODUCTION' ||
                secret.length < 32
            ) {
                throw new Error(
                    'JWT_SECRET must be a strong secret (at least 32 characters) in production!\n' +
                    'Generate a strong secret using: openssl rand -base64 32'
                );
            }
        }
    }

    /**
     * Validate configuration on initialization
     */
    public validate(): void {
        this.validateJwtSecret();

        // Ensure bcrypt rounds is reasonable
        if (this.auth.bcryptRounds < 10 || this.auth.bcryptRounds > 15) {
            console.warn(
                `Warning: BCRYPT_ROUNDS should be between 10-15 for security and performance. Current: ${this.auth.bcryptRounds}`
            );
        }

        // Log configuration (without secrets)
        console.log('✅ Configuration loaded successfully:');
        console.log(`   Environment: ${this.server.nodeEnv}`);
        console.log(`   Port: ${this.server.port}`);
        console.log(`   Database: ${this.maskConnectionString(this.database.url)}`);
        console.log(`   CORS Origin: ${this.security.corsOrigin}`);
        console.log(`   JWT Expiry: ${this.auth.jwtExpiry}`);
        console.log(`   Bcrypt Rounds: ${this.auth.bcryptRounds}`);
    }

    /**
     * Mask sensitive parts of connection string for logging
     */
    private maskConnectionString(connectionString: string): string {
        try {
            const url = new URL(connectionString);
            if (url.password) {
                url.password = '****';
            }
            return url.toString();
        } catch {
            return 'postgresql://****@****';
        }
    }
}

// Create and validate configuration instance
const config = new Config();

// Validate on module load (fail-fast approach)
try {
    config.validate();
} catch (error) {
    console.error('❌ Configuration Error:', error instanceof Error ? error.message : error);
    console.error('\nPlease check your .env file or environment variables.');
    process.exit(1);
}

export default config;
