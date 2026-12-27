# Deployment Guide

This guide covers deploying the NutriTrack application for local hosting and production environments.

## Table of Contents
- [Local Development](#local-development)
- [Production Deployment](#production-deployment)
  - [Frontend (GitHub Pages)](#frontend-github-pages)
  - [Backend Options](#backend-deployment-options)
  - [Database Setup](#database-setup)
- [Environment Configuration](#environment-configuration)
- [Security Checklist](#security-checklist)

---

## Local Development

### Prerequisites
- Node.js 20.19+ or 22.12+
- PostgreSQL 14+
- npm or yarn

### 1. Database Setup

```bash
# Create database
createdb nutritrack

# Run schema
psql nutritrack < backend/src/database/schema.sql
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env with your configuration
# IMPORTANT: Set a strong JWT_SECRET!
# Generate with: openssl rand -base64 32

# Start development server
npm run dev
```

The backend will run on `http://localhost:5000`

### 3. Frontend Setup

```bash
# From project root
npm install

# Create environment file
cp .env.example .env

# Start development server
npm run dev
```

The frontend will run on `http://localhost:5173`

---

## Production Deployment

### Frontend (GitHub Pages)

GitHub Pages hosts **static files only**, perfect for the React frontend.

#### Step 1: Build the Frontend

```bash
# Create production .env with backend API URL
echo "VITE_API_URL=https://your-backend.render.com" > .env.production

# Build
npm run build
```

#### Step 2: Configure for GitHub Pages

Update `vite.config.ts`:
```typescript
base: '/Calorieschart/',  // Replace with your repository name
```

#### Step 3: Deploy

**Option A: GitHub Actions (Recommended)**

Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          
      - name: Install dependencies
        run: npm install
        
      - name: Build
        run: npm run build
        env:
          VITE_API_URL: ${{ secrets.VITE_API_URL }}
          
      - name: Deploy
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

Add `VITE_API_URL` to GitHub Secrets (Settings → Secrets).

**Option B: Manual Deployment**

```bash
npm run build

# Install gh-pages
npm install -g gh-pages

# Deploy
gh-pages -d dist
```

Enable GitHub Pages in repository settings → Pages → Source: gh-pages branch.

---

### Backend Deployment Options

The backend needs a Node.js environment with PostgreSQL support.

#### Option 1: Render.com (Recommended - Free Tier)

**Features:**
- ✅ Free tier with 750 hours/month
- ✅ Free PostgreSQL database
- ✅ Automatic HTTPS
- ✅ Easy deployment from GitHub

**Steps:**

1. Push code to GitHub

2. Go to [Render.com](https://render.com) and create account

3. Create PostgreSQL Database:
   - Click "New +" → "PostgreSQL"
   - Name: `nutritrack-db`
   - Plan: Free
   - Copy the **Internal Database URL** (starts with `postgresql://`)

4. Create Web Service:
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Name: `nutritrack-backend`
   - Root Directory: `backend`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Plan: Free

5. Add Environment Variables:
   ```
   NODE_ENV=production
   PORT=5000
   DATABASE_URL=[paste Internal Database URL from step 3]
   DATABASE_POOL_MIN=2
   DATABASE_POOL_MAX=10
   JWT_SECRET=[generate with: openssl rand -base64 32]
   JWT_EXPIRY=7d
   BCRYPT_ROUNDS=12
   OPEN_FOOD_FACTS_URL=https://world.openfoodfacts.org/api/v2
   CORS_ORIGIN=https://yourusername.github.io
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100
   ```

6. Run database schema:
   ```bash
   # Connect to Render Shell (in dashboard)
   psql $DATABASE_URL < src/database/schema.sql
   ```

7. Copy your service URL (e.g., `https://nutritrack-backend.onrender.com`)

#### Option 2: Railway.app

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Initialize
cd backend
railway init

# Add PostgreSQL
railway add

# Set environment variables
railway variables set NODE_ENV=production
railway variables set JWT_SECRET=$(openssl rand -base64 32)
# ... set other variables

# Deploy
railway up
```

#### Option 3: Fly.io

```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Login
flyctl auth login

# Launch app
cd backend
flyctl launch

# Add PostgreSQL
flyctl postgres create

# Connect database
flyctl postgres attach

# Deploy
flyctl deploy
```

#### Option 4: Self-Hosted (Home Server/VPS)

```bash
# On your server
cd /var/www
git clone https://github.com/yourusername/Calorieschart.git
cd Calorieschart/backend

# Install dependencies
npm install

# Build
npm run build

# Create .env with production values

# Use PM2 for process management
npm install -g pm2
pm2 start dist/server.js --name nutritrack-backend
pm2 save
pm2 startup
```

**Nginx reverse proxy:**
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

### Database Setup

#### Running Migrations

**Local PostgreSQL:**
```bash
psql nutritrack < backend/src/database/schema.sql
```

**Render.com:**
Use the Shell feature in Render dashboard after database is created.

**Railway/Fly.io:**
Connect via their CLI tools and run the schema.

---

## Environment Configuration

### Backend (.env)

**Required Variables:**
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - **Must be strong in production** (32+ characters)
- `CORS_ORIGIN` - Your frontend URL

**Optional Variables:**
- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `BCRYPT_ROUNDS` - Password hashing rounds (default: 12)
- `JWT_EXPIRY` - Token expiration (default: 7d)

### Frontend (.env)

**Required Variables:**
- `VITE_API_URL` - Backend API URL (without /api suffix)

**Examples:**
```bash
# Local development
VITE_API_URL=http://localhost:5000

# Production with Render
VITE_API_URL=https://nutritrack-backend.onrender.com

# Production with custom domain
VITE_API_URL=https://api.yourdomain.com
```

---

## Security Checklist

Before deploying to production:

### Backend
- [ ] Generate strong `JWT_SECRET` (32+ characters, cryptographically random)
- [ ] Set `NODE_ENV=production`
- [ ] Use HTTPS in production (Render/Railway provide this automatically)
- [ ] Verify `CORS_ORIGIN` matches your frontend URL exactly
- [ ] Ensure database connection uses SSL in production
- [ ] Never commit `.env` files to git
- [ ] Review rate limiting settings for your expected traffic
- [ ] Set up monitoring and logging

### Frontend
- [ ] Set correct `VITE_API_URL` for production backend
- [ ] Update `base` in `vite.config.ts` for GitHub Pages path
- [ ] Enable HTTPS (GitHub Pages does this automatically)
- [ ] Test CORS configuration with production URLs
- [ ] Verify all API calls use environment variables

### Database
- [ ] Use strong PostgreSQL password
- [ ] Restrict database access to backend service only
- [ ] Enable SSL connections
- [ ] Set up regular backups
- [ ] Review and apply database indexes for performance

### General
- [ ] Review all environment variables are set correctly
- [ ] Test complete user flow in production environment
- [ ] Set up error monitoring (e.g., Sentry)
- [ ] Configure logging for debugging
- [ ] Plan for database backups and restore procedures
- [ ] Document rollback procedures

---

## Troubleshooting

### CORS Errors
- Ensure `CORS_ORIGIN` in backend matches frontend URL exactly
- Check that frontend is using correct `VITE_API_URL`
- Verify no trailing slashes in URLs

### Database Connection Issues
- Verify `DATABASE_URL` format: `postgresql://user:pass@host:port/db`
- Check database service is running
- Confirm network/firewall rules allow connection
- For cloud services, use internal database URL if available

### JWT Token Issues
- Ensure `JWT_SECRET` is the same value used to sign tokens
- Check token hasn't expired
- Verify `httpOnly` and `secure` cookie settings

### Build Failures
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Check Node.js version matches requirements (20.19+)
- Verify all environment variables are set during build

---

## Support

For issues:
1. Check the troubleshooting section above
2. Review environment variables configuration
3. Check server logs for detailed error messages
4. Open an issue on GitHub with:
   - Error message
   - Steps to reproduce
   - Environment details (OS, Node version, etc.)
