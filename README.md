# NutriTrack - Full-Stack Nutrition Tracking Application

A comprehensive nutrition tracking web application combining the best features of MyFitnessPal (nutrition tracking, calorie counting) and Yuka (food quality scoring, ingredient analysis).

## Project Structure

```
Calorieschart/
├── frontend/              # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API client, external services
│   │   ├── store/         # Zustand state management
│   │   ├── types/         # TypeScript interfaces
│   │   ├── lib/           # Utilities
│   │   └── main.tsx       # Entry point
│   └── package.json
│
└── backend/               # Express + TypeScript + PostgreSQL
    ├── src/
    │   ├── controllers/   # Request handlers
    │   ├── services/      # Business logic
    │   ├── routes/        # API routes
    │   ├── middleware/    # Auth, validation, rate limiting
    │   ├── config/        # Database config
    │   ├── database/      # SQL schemas
    │   ├── utils/         # Helper functions
    │   └── server.ts      # Entry point
    └── package.json
```

## Features Implemented

### ✅ Phase 1 Complete
- **Frontend:**
  - React + TypeScript + Tailwind CSS
  - Barcode scanning (html5-qrcode)
  - Food quality scoring (Yuka-style)
  - Macro/calorie tracking dashboard
  - Offline-first design (IndexedDB)

- **Backend:**
  - Express + TypeScript
  - PostgreSQL database
  - JWT authentication (HttpOnly cookies)
  - bcrypt password hashing (12 rounds)
  - Rate limiting (5 auth/15min, 100 API/15min)
  - Input validation & sanitization
  - Open Food Facts API integration with caching
  - RBAC (users only access own data)
  - Audit logging
  - CORS & security headers

### 🚧 In Progress
- Frontend migration to use backend API
- User registration/login UI
- Profile management

### 📋 Planned
- Multi-day diary view
- Recipe management
- Meal planning
- Weight/water logging
- Progress charts
- Alternative food suggestions
- Eco-score visualization
- GDPR compliance (data export/delete)

## Setup

### Prerequisites
- Node.js 20.19+ or 22.12+
- PostgreSQL 14+
- npm or yarn

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database credentials
createdb nutritrack
psql nutritrack < src/database/schema.sql
npm run dev
```

### Frontend Setup
```bash
npm install
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Food
- `GET /api/food/search?q=query` - Search foods
- `GET /api/food/barcode/:code` - Get by barcode

### Logs
- `POST /api/logs` - Log food entry
- `GET /api/logs/:date` - Get daily log
- `DELETE /api/logs/:id` - Delete entry

## Security Features

- ✅ HTTPS enforced (production)
- ✅ bcrypt password hashing (12 rounds)
- ✅ JWT with HttpOnly, Secure, SameSite cookies
- ✅ Rate limiting on all endpoints
- ✅ Input validation & sanitization
- ✅ CORS configured
- ✅ Security headers (helmet)
- ✅ Audit logging
- ✅ RBAC implementation

## Tech Stack

**Frontend:**
- React 19
- TypeScript
- Vite
- TailwindCSS
- Zustand (state)
- Recharts (charts)
- html5-qrcode (barcode)
- axios (HTTP client)

**Backend:**
- Node.js + Express
- TypeScript
- PostgreSQL
- bcrypt
- jsonwebtoken
- helmet
- express-rate-limit
- express-validator

## Development

```bash
# Frontend
npm run dev          # Start dev server
npm run build        # Build for production
npm run lint         # Lint code

# Backend
cd backend
npm run dev          # Start with nodemon
npm run build        # Build TypeScript
npm start            # Start production server
```

## License

ISC
