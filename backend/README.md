# NutriTrack Backend API

Backend API for the NutriTrack nutrition tracking application.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

3. Update `.env` with your database credentials and JWT secret.

4. Set up PostgreSQL database:
```bash
createdb nutritrack
psql nutritrack < src/database/schema.sql
```

5. Start development server:
```bash
npm run dev
```

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm test` - Run tests
- `npm run lint` - Lint code

## API Endpoints

### Health Check
- `GET /api/health` - Server health status

### Authentication (Coming Soon)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Food (Coming Soon)
- `GET /api/food/search?q=query` - Search foods
- `GET /api/food/barcode/:code` - Get food by barcode
- `POST /api/food` - Create custom food

### Logs (Coming Soon)
- `POST /api/logs` - Log food entry
- `GET /api/logs/:date` - Get daily log
- `PUT /api/logs/:id` - Update log entry
- `DELETE /api/logs/:id` - Delete log entry

##Security

- HTTPS enforced in production
- bcrypt password hashing (12 rounds)
- JWT authentication with HttpOnly cookies
- Rate limiting on all endpoints
- Input validation and sanitization
- CORS configured for frontend origin
- Security headers via Helmet

## Environment Variables

See `.env.example` for all required environment variables.
