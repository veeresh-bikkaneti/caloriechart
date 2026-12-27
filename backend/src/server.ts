import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import config from './config/config';
import authRoutes from './routes/auth.routes';
import foodRoutes from './routes/food.routes';
import logRoutes from './routes/log.routes';

const app = express();
const PORT = config.server.port;

// Security middleware
app.use(helmet());
app.use(cors({
    origin: config.security.corsOrigin,
    credentials: true,
}));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/food', foodRoutes);
app.use('/api/logs', logRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        error: {
            message: err.message || 'Internal server error',
            ...(config.server.nodeEnv === 'development' && { stack: err.stack }),
        },
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 Environment: ${config.server.nodeEnv}`);
    console.log(`🔒 CORS origin: ${config.security.corsOrigin}`);
});

export default app;

