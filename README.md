# Cooperative Credit Intelligence Platform (CCIP)

Enterprise-grade Multi-Tenant SaaS for Cooperative Credit Societies, Multi-State Cooperative Institutions, Chit Funds, and Licensed Money Lenders.

## Features

- **Multi-Tenant Architecture** — Isolated institution data with shared borrower intelligence
- **Borrower Management** — Cross-institution lookup, duplicate detection, unified profiles
- **Loan Management** — Full lifecycle tracking with EMI schedules
- **NPA Monitoring** — Automated detection, risk alerts, dashboard metrics
- **Legal Recovery** — Case tracking for MCS Act, NI Act, arbitration, and more
- **Risk Intelligence Engine** — Dynamic borrower risk scoring
- **RBAC** — Super Admin, Institution Admin, Loan Officer, Recovery Officer
- **Audit & Compliance** — Immutable audit trail for all activities

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, ShadCN UI, TanStack Query |
| Backend | Node.js, Express, TypeScript, Prisma, PostgreSQL, JWT |
| Infra | Docker, Nginx, GitHub Actions |

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (for PostgreSQL)

### Setup

```bash
# Clone and install
npm install

# Start PostgreSQL
docker compose up -d postgres

# Configure environment
cp .env.example backend/.env

# Run migrations and seed
npm run db:migrate
npm run db:seed

# Start development servers
npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000/api/v1
- **API Health**: http://localhost:4000/health

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@ccip.platform | Admin@123 |
| Institution Admin | admin@demo-society.coop | Admin@123 |
| Loan Officer | officer@demo-society.coop | Officer@123 |
| Recovery Officer | recovery@demo-society.coop | Recovery@123 |

## Project Structure

```
├── backend/          # Express API + Prisma
├── frontend/         # React SPA
├── docker/           # Nginx config
├── .github/          # CI/CD workflows
└── docker-compose.yml
```

## API Documentation

Base URL: `/api/v1`

| Module | Endpoints |
|--------|-----------|
| Auth | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` |
| Tenants | `GET/POST /tenants`, `GET/PATCH /tenants/:id` |
| Borrowers | `GET/POST /borrowers`, `GET /borrowers/search`, `GET /borrowers/:id/risk` |
| Loans | `GET/POST /loans`, `PATCH /loans/:id`, `GET /loans/:id/installments` |
| NPA | `GET /npa`, `GET /npa/dashboard` |
| Legal | `GET/POST /legal-cases`, `POST /legal-cases/:id/updates` |
| Dashboard | `GET /dashboard/super-admin`, `GET /dashboard/institution` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read` |
| Audit | `GET /audit-logs` |

## License

Proprietary — All rights reserved.
