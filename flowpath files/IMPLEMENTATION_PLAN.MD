# VentureIQ Backend Implementation Plan

## Goal Description
Build a robust backend for VentureIQ to support the Risk Assessment and Venture Analysis dashboard. The backend will handle user authentication, persist risk analysis data, and manage Monte Carlo simulation results.

## User Review Required
> [!IMPORTANT]
> **Stack Choices**:
> - **Database**: PostgreSQL (via Neon or Supabase) - Best for relational financial data.
> - **ORM**: Drizzle ORM - Lightweight, type-safe, great SQL control.
> - **Auth**: NextAuth.js (v5) - Standard for Next.js.
> - **Validation**: Zod (already installed).

## Proposed Changes

### 1. Database & ORM Setup
- **Initialize Drizzle ORM**: Configure `drizzle.config.ts` and `lib/db.ts`.
- **Define Schema**:
    - `users`: Standard auth fields.
    - `projects`: Stores venture details.
    - `risk_assessments`: Stores values for Market, Funding, Team, etc. risks.
    - `simulations`: Stores Monte Carlo results (p10, median, p90) for varying scenarios.

### 2. Authentication
- **Setup NextAuth**: Configure `auth.ts` with credentials (and potentially OAuth providers).
- **Protect Routes**: Middleware to secure `/dashboard`.

### 3. API Development (`app/api/`)
- **`GET /api/projects/:id/risk`**: Retrieve risk data.
- **`POST /api/projects/:id/risk`**: Update risk data.
- **`GET /api/projects/:id/simulation`**: Retrieve simulation results.
- **`POST /api/projects/:id/simulation`**: Trigger/Save simulation.

### 4. Frontend Integration
- **Refactor Components**: Update `RiskOverview.tsx` and `MonteCarloSimulation.tsx` to fetch data from API instead of using hardcoded mock data.
- **Loading States**: Add skeletons for async data fetching.

## Verification Plan

### Automated Tests
- **API Tests**: Use `jest` or `vitest` to verify API response structures.
- **Schema Validation**: Verify Zod schemas match DB types.

### Manual Verification
1.  **Sign Up/Login**: Create a new user account.
2.  **Dashboard Load**: Ensure dashboard loads without errors and fetches (initially empty or seeded) data.
3.  **Data Persistence**: Modify a risk value, reload page, ensure value persists.
