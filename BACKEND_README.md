# FindIT Backend API - Complete Documentation

## Quick Start (For Your FindIT Project)

### 1. Database Setup (Neon PostgreSQL)

Your database connection string:
```
postgresql://neondb_owner:npg_fwT8hm9MWPiS@ep-sweet-salad-biihx7w7-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

### 2. Run the Migration

```bash
# Install psql if not installed
# macOS: brew install libpq
# Then run:
psql 'postgresql://neondb_owner:npg_fwT8hm9MWPiS@ep-sweet-salad-biihx7w7-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require' -f sql/schema.sql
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

### 4. Update Frontend

Add to your `index.html` AFTER the existing script:
```html
<script src="api-client.js"></script>
<script src="api-adapter.js"></script>
```

### 5. Update API Base URL

In `api-adapter.js`, change:
```javascript
const API_BASE_URL = 'http://your-domain.vercel.app/api';
```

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
- `POST /api/auth/login` - Login with student ID

## File Structure

```
findit/
├── api-client.js       # Frontend API client
├── api-adapter.js      # Adapter for existing script
├── index.html          # (Update this)
├── package.json        # (Add dependencies)
├── lib/
│   └── db/
│       └── index.js    # Database connection
├── api/
│   ├── index.js        # Main router
│   ├── items/
│   ├── claims/
│   ├── users/
│   ├── notifications/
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