# Quick Setup Guide

Follow these steps to get Study Planner running on your machine.

## Prerequisites

- Node.js v20+
- Docker & Docker Compose
- Google Cloud account (for Google Calendar)
- Microsoft Azure account (for Outlook Calendar)

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

This will install dependencies for the root, server, and client.

### 2. Start PostgreSQL

```bash
npm run docker:up
```

### 3. Configure Environment Variables

#### Server Environment

Edit `server/.env` with your OAuth credentials:

```bash
cd server
cp .env.example .env
# Edit .env with your Google and Microsoft OAuth credentials
```

**Required credentials:**
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `MICROSOFT_CLIENT_ID`
- `MICROSOFT_CLIENT_SECRET`

See [README.md](README.md) for detailed instructions on obtaining these credentials.

#### Client Environment

```bash
cd client
cp .env.example .env
# Default values should work for local development
```

### 4. Set Up Database

```bash
npm run db:setup
```

This will:
- Generate Prisma client
- Run database migrations
- Create all tables

### 5. Start Development Servers

From the root directory:

```bash
npm run dev
```

This will start both backend and frontend concurrently.

**URLs:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Prisma Studio: Run `npm run db:studio` (separate terminal)

## Verification

1. Open http://localhost:3000
2. You should see the Study Planner landing page
3. Click "Continue with Google" or "Continue with Microsoft"
4. Complete OAuth flow
5. You should be redirected to the dashboard

## Troubleshooting

### Database Issues

```bash
# View database logs
npm run docker:logs

# Reset database (caution: deletes all data)
cd server
npx prisma migrate reset
```

### Port Conflicts

If ports are already in use:
- Backend (5000): Change `PORT` in `server/.env`
- Frontend (3000): Change port in `client/vite.config.ts`
- PostgreSQL (5432): Change port in `docker-compose.yml` and `DATABASE_URL`

### OAuth Issues

- Verify redirect URIs in Google/Microsoft console match exactly
- Check that all required permissions are granted
- Ensure credentials in `.env` are correct
- Clear browser cookies and try again

## Next Steps

After successful setup:

1. Connect your Google Calendar in Settings
2. Connect your Outlook Calendar in Settings
3. Click "Sync Calendars" to import events
4. Create a custom event
5. View study statistics

For detailed documentation, see [README.md](README.md).
