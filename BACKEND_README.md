# FindIT Backend API - Complete Documentation

## Quick Start (For Your FindIT Project)

### 1. Database Setup (Neon PostgreSQL)

Your database connection string:
```
postgresql://<USER>:<PASSWORD>@<NEON_HOST>/<DATABASE>?sslmode=require
```

> Never commit your real `DATABASE_URL` connection string to Git. Store it in `.env.local` locally and in Vercel Project Environment Variables.

### 2. Run the Migration

```bash
# Install psql if not installed
# macOS: brew install libpq
# Then run with your DATABASE_URL from Neon:
psql "$DATABASE_URL" -f sql/schema.sql
```

### 3. Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Navigate to your project
cd /path/to/your/findit-frontend

# Initialize Vercel (if not already)
vercel init

# Set environment variable
vercel env add DATABASE_URL

# Deploy
vercel --prod
```

### 4. Frontend Scripts

`index.html` loads `api-client.js` and `api-adapter.js` with `defer` before `script.js` so `window.findITApi` is available at startup:
```html
<script src="api-client.js" defer></script>
<script src="api-adapter.js" defer></script>
<script src="script.js" defer></script>
```

### 5. Update API Base URL

In `api-adapter.js`, the API base URL uses `'/api'` by default so it works seamlessly across production, preview deployments, and local `vercel dev`.

### 6. Push to GitHub

```bash
git add .
git commit -m "Add backend API and frontend integration"
git push origin main
```

## API Endpoints

### Items
- `GET /api/items` - List all items with optional filters
- `GET /api/items/:id` - Get single item
- `POST /api/items` - Create new item
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item

### Claims
- `GET /api/claims` - List all claims
- `GET /api/claims/:id` - Get claim
- `POST /api/claims` - Submit claim
- `PUT /api/claims/:id` - Review/approve/reject claim

### Users
- `GET /api/users` - List users
- `GET /api/users/:id` - Get user profile

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id` - Update notification

### Auth
- `POST /api/auth/login` - Sign in with Student ID and password
- `POST /api/auth/signup` - Create a new student account

## File Structure

```
findit/
├── api-client.js       # Frontend API client
├── api-adapter.js      # Adapter for existing script
├── index.html          # (Update this)
├── package.json        # (Add dependencies)
├── lib/
│   ├── api-utils.js    # Shared request parsing & camelCase row mappers
│   └── db/
│       └── index.js    # Database connection pool
├── api/
│   ├── items/
│   ├── claims/
│   ├── users/
│   ├── notifications/
│   ├── traffic/
│   └── auth/login.js
├── sql/
│   └── schema.sql      # Database schema
└── BACKEND_README.md
```

## Need Help?

1. **Database connection issues**: Check `DATABASE_URL` env var in Vercel
2. **CORS issues**: Vercel handles this automatically
3. **404 errors**: Check file structure matches Vercel expectations
4. **Missing data**: Run `sql/schema.sql` to seed the database

## Local Development

```bash
# Create .env file
echo "DATABASE_URL=your-neon-connection-string" > .env.local

# Install dependencies
npm install

# Install Vercel CLI
npm install -g vercel

# Run locally
vercel dev
```