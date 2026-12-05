# FindIT - Design Documentation

## Overview

FindIT is a campus-wide Lost & Found management system built with vanilla JavaScript and PostgreSQL. This document outlines the design decisions, architecture, and implementation details.

## Architecture

### Frontend Architecture

The frontend follows a client-side MVC pattern:

- **Model**: `state` object holds all application data (items, claims, users, notifications)
- **View**: HTML templates rendered by JavaScript functions
- **Controller**: Event handlers and navigation logic

### Key Design Decisions

1. **Vanilla JavaScript**: No frameworks - uses native ES6+ features for simplicity and fast loading
2. **localStorage for Demo Mode**: Single-user demo mode persists data in browser storage
3. **API-Driven Data Layer**: `api-client.js` abstracts API calls, swappable between localStorage and API
4. **CSS Utility-First**: `style.css` uses semantic class names for consistent styling

## Data Model

### Users Table
```sql
CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(100),
    initials VARCHAR(10),
    student_id VARCHAR(50) NOT NULL UNIQUE,
    department VARCHAR(255),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Items Table
```sql
CREATE TABLE items (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    zone VARCHAR(100) NOT NULL,
    location_detail TEXT,
    date_found VARCHAR(20),
    reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    custody_status VARCHAR(100) DEFAULT 'Held by Finder',
    status VARCHAR(20) DEFAULT 'active',
    finder_id VARCHAR(50),
    finder_name VARCHAR(255),
    secret_question TEXT,
    secret_answer TEXT,
    handover_note TEXT,
    private_photo TEXT,
    recovered_at TIMESTAMP
);
```

### Claims Table
```sql
CREATE TABLE claims (
    id VARCHAR(50) PRIMARY KEY,
    item_id VARCHAR(50) NOT NULL,
    claimant_id VARCHAR(50) NOT NULL,
    claimant_name VARCHAR(255),
    answer TEXT,
    note TEXT,
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    handover JSON
);
```

### Page Views Table (Traffic Tracking)
```sql
CREATE TABLE page_views (
    id VARCHAR(50) PRIMARY KEY,
    page VARCHAR(100) NOT NULL,
    user_id VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Views & Navigation

1. **Home Dashboard** - Search and filter items, quick stats
2. **Browse Items** - Full list view with detailed filters
3. **Report Found Item** - Form to submit new reports
4. **Item Details** - View item, submit claim, request handover
5. **Review Claim** - Finders review and approve claims
6. **Verified Handover** - Confirm item recovery
7. **My Reports** - Finder's submitted reports
8. **My Claims** - Claimant's submitted claims
9. **Profile** - Demo settings and user info
10. **Traffic Dashboard** - Analytics and usage metrics

## Security Considerations

1. **Secret Answer Verification**: Claims require knowledge of secret answer set by finder
2. **Private Photos**: Stored as base64, visible only to finder and claimant via secret answer
3. **Handover Details**: Shared only through the secret answer verification flow

## Performance Optimizations

1. **Index Strategy**:
   - `idx_items_status` - Fast filtering of active/inactive items
   - `idx_items_zone` - Zone-based filtering
   - `idx_items_finder` - Finder's reports lookup
   - `idx_page_views_timestamp` - Time-based analytics queries
   - `idx_page_views_page` - Page-level analytics

2. **Query Optimization**: Dashboard stats use parallel queries with `Promise.all`

## Deployment

- **Frontend**: Deployed to Vercel (global CDN)
- **Database**: Neon PostgreSQL serverless
- **API**: Vercel Serverless Functions
- **Environment**: `DATABASE_URL` env var for database connection

## Traffic Dashboard Design

The Traffic Dashboard displays:

1. **Total Views Today** - All page views combined
2. **Active Reports** - Items awaiting owner verification
3. **Recovered Today** - Items returned to owners
4. **Current Visitors** - Users active in last 5 minutes
5. **Top Pages Today** - Most visited pages table
6. **Activity Today** - Claims, monthly views, recovered items
7. **Traffic Distribution** - Hourly traffic pattern

Page views are tracked:
- In localStorage for demo mode
- Via API POST to `/api/traffic` in production
- Recorded on every navigation to main views