# FindIT Features

## Core Features

### 1. Lost & Found Management

**Report Found Items**
- Quick 1-minute submission form
- Category selection (Electronics, Books, Keys, etc.)
- Zone/location selection across campus
- Photo upload with private handling
- Secret question/answer for verification

**Browse Available Items**
- Search by keyword
- Filter by category and zone
- Real-time status indicators
- Map-based zone visualization

**Claim Ownership**
- Submit ownership claims with secret answer
- Private verification flow
- Status tracking (pending/approved/rejected)
- Handover coordination

**Item Handover Process**
- Verified pick-up locations
- Scheduled handover times
- Confirmation receipts
- Recovery status tracking

### 2. User Dashboard

**Personal Reports**
- View all items you've reported as finder
- Track claim status
- Manage handover details

**Personal Claims**
- View your submitted claims
- Check approval status
- Find pickup locations

**Profile Management**
- Switch between demo personas
- Student ID display
- Department information

### 3. Traffic Analytics Dashboard

**Real-Time Metrics**
- Total page views today
- Active reports count
- Recovered items today
- Current active visitors (last 5 minutes)

**Traffic Analysis**
- Top pages visited today
- Hourly traffic distribution
- Monthly view trends
- Claims-to-recovery conversion

**Analytics Table**
- Page-by-page view counts
- Percentage of total traffic
- Historical comparison

## Technical Features

### Data Persistence
- SQLite/PostgreSQL backend
- JSON storage for demo mode
- API synchronization capability

### Offline Support
- Works without network (demo mode)
- localStorage caching
- Sync when online

### Security
- Secret answer verification
- Private note handling
- Secure handover coordination

### Performance
- Instant search across all items
- Lazy loading for photos
- Efficient indexing strategy

## API Endpoints

### Items
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/items` | GET | List items with optional filters |
| `/api/items/:id` | GET | Get single item details |
| `/api/items` | POST | Create new item report |
| `/api/items/:id` | PUT | Update item details |
| `/api/items/:id` | DELETE | Remove item |

### Claims
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/claims` | GET | List claims with filters |
| `/api/claims/:id` | GET | Get claim details |
| `/api/claims` | POST | Submit new claim |
| `/api/claims/:id` | PUT | Approve/reject claim |

### Users
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/users` | GET | List users |
| `/api/users/:id` | GET | Get user profile |

### Traffic
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/traffic` | GET | Dashboard statistics |
| `/api/traffic` | POST | Record page view |

## Demo Accounts

| Name | Student ID | Department |
|------|------------|------------|
| Tanmay Gupta | MAINS-43925 | B.Tech Computer Science |
| Riya Sharma | MAINS-44108 | B.Sc Physics |
| Arjun Mehta | MAINS-43712 | B.Tech Mechanical Engineering |

## Deployment

- **Production URL**: https://findit-o5ox0uc7d-tanmay-05d5.vercel.app
- **Database**: Neon PostgreSQL serverless
- **API Host**: Vercel Serverless Functions