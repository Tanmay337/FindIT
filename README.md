# FindIT - Campus Lost & Found System

[Live Demo](https://findit-o5ox0uc7d-tanmay-05d5.vercel.app)

A centralized campus Lost & Found management system with clear custody status, private ownership verification, and secure handovers.

![Dashboard Preview](./preview.png)

## Features

- **Report Found Items** - Quick 1-minute submission form
- **Browse Items** - Search and filter across campus zones
- **Claim Ownership** - Private verification with secret questions
- **Handover Coordination** - Schedule and verify item recovery
- **Traffic Analytics** - Real-time dashboard with usage metrics

## Demo Accounts

| Name | Student ID | Department |
|------|------------|------------|
| Tanmay Gupta | MAINS-43925 | B.Tech Computer Science |
| Riya Sharma | MAINS-44108 | B.Sc Physics |
| Arjun Mehta | MAINS-43712 | B.Tech Mechanical Engineering |

## Tech Stack

- **Frontend**: Vanilla JavaScript (ES6+), HTML5, CSS
- **Database**: PostgreSQL (Neon serverless)
- **Backend**: Vercel Serverless Functions
- **Deployment**: Vercel

## Local Development

```bash
# Clone the repo
git clone https://github.com/Tanmay337/FindIT.git
cd FindIT

# No build step - open index.html directly
# For API development:
npm install
vercel dev
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/items` | GET/POST | Items CRUD |
| `/api/claims` | GET/POST/PUT | Claims management |
| `/api/users` | GET | User profiles |
| `/api/traffic` | GET/POST | Traffic analytics |

## Documentation

- [Features](Features.md) - Complete feature documentation
- [Design](design.md) - Architecture and technical design
- [Backend README](BACKEND_README.md) - Database and deployment guide

## License

MIT