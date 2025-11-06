# Study Planner

A modern, full-stack web application for organizing your academic life. Sync your Google Calendar and Outlook Calendar, track study sessions, and manage deadlines all in one place.

![Study Planner](https://img.shields.io/badge/Status-MVP-green)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)
![React](https://img.shields.io/badge/React-18.2-blue)
![Node.js](https://img.shields.io/badge/Node.js-20+-green)

## Features

### Calendar Integration
- **Google Calendar Sync**: Automatically sync events from your Google Calendar
- **Outlook Calendar Sync**: Integrate your Microsoft Outlook Calendar
- **Unified View**: See all your events from multiple sources in one calendar
- **Custom Events**: Create and manage custom events that can be saved to either calendar

### Study Management
- **Study Sessions**: Track your study time with detailed session logging
- **Pomodoro Timer**: Built-in Pomodoro technique support
- **Statistics**: View your study patterns and productivity metrics
- **Subject Tracking**: Organize study sessions by subject

### Smart Features
- **Color Coding**: Events are color-coded by source (Google, Microsoft, Custom)
- **Category Filtering**: Filter events by category (School, Personal, Deadline, Exam, etc.)
- **Source Toggles**: Show/hide events from specific calendar sources
- **Deadline Tracking**: Never miss an assignment or exam

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **shadcn/ui** for beautiful UI components
- **FullCalendar** for calendar visualization
- **Zustand** for state management
- **React Router** for navigation
- **Axios** for API calls

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **Prisma ORM** for database management
- **PostgreSQL** for data storage
- **Passport.js** for OAuth authentication
- **JWT** for session management

### Infrastructure
- **Docker Compose** for PostgreSQL setup
- **OAuth 2.0** for secure calendar access
- **RESTful API** architecture

## Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v20 or higher)
- **npm** or **yarn**
- **Docker** and **Docker Compose**
- **Git**

You'll also need:
- Google Cloud Platform account (for Google Calendar API)
- Microsoft Azure account (for Microsoft Graph API)

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Study_Planner
```

### 2. Set Up Google Calendar API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google Calendar API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure the OAuth consent screen
6. Set authorized redirect URIs:
   - `http://localhost:5000/api/auth/google/callback`
7. Save your **Client ID** and **Client Secret**

### 3. Set Up Microsoft Graph API

1. Go to [Azure Portal](https://portal.azure.com/)
2. Navigate to **Azure Active Directory** → **App registrations**
3. Click **New registration**
4. Set redirect URI:
   - `http://localhost:5000/api/auth/microsoft/callback`
5. Go to **Certificates & secrets** → Create a new client secret
6. Go to **API permissions** → Add these permissions:
   - `User.Read`
   - `Calendars.Read`
   - `Calendars.ReadWrite`
   - `offline_access`
7. Grant admin consent for the permissions
8. Save your **Application (client) ID**, **Client Secret**, and **Directory (tenant) ID**

### 4. Configure Environment Variables

#### Backend (.env)

```bash
cd server
cp .env.example .env
```

Edit `server/.env` with your values:

```env
# Database
DATABASE_URL="postgresql://study_planner:study_planner_password@localhost:5432/study_planner"

# Server
PORT=5000
NODE_ENV=development

# Session & JWT Secrets (Change these in production!)
SESSION_SECRET=your-super-secret-session-key-change-this-in-production
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Google OAuth (Use your credentials from step 2)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Microsoft OAuth (Use your credentials from step 3)
MICROSOFT_CLIENT_ID=your-microsoft-client-id
MICROSOFT_CLIENT_SECRET=your-microsoft-client-secret
MICROSOFT_REDIRECT_URI=http://localhost:5000/api/auth/microsoft/callback
MICROSOFT_TENANT_ID=common

# Frontend URL
FRONTEND_URL=http://localhost:3000

# CORS
CORS_ORIGIN=http://localhost:3000
```

#### Frontend (.env)

```bash
cd ../client
cp .env.example .env
```

The client `.env` should contain:

```env
VITE_API_URL=http://localhost:5000
```

### 5. Install Dependencies

#### Backend

```bash
cd server
npm install
```

#### Frontend

```bash
cd ../client
npm install
```

### 6. Start PostgreSQL Database

From the root directory:

```bash
docker-compose up -d
```

This will start PostgreSQL on port 5432.

### 7. Set Up Database Schema

```bash
cd server
npx prisma generate
npx prisma migrate dev --name init
```

### 8. Start the Application

You'll need two terminal windows:

#### Terminal 1: Backend

```bash
cd server
npm run dev
```

Backend will run on `http://localhost:5000`

#### Terminal 2: Frontend

```bash
cd client
npm run dev
```

Frontend will run on `http://localhost:3000`

## Usage

### First Time Setup

1. Open your browser and go to `http://localhost:3000`
2. Click **"Continue with Google"** or **"Continue with Microsoft"**
3. Authorize the application to access your calendar
4. You'll be redirected to the dashboard

### Dashboard Features

- **Calendar View**: See all your events in a unified calendar
- **Quick Actions**: Create new events or sync your calendars
- **Source Filters**: Toggle visibility of Google, Microsoft, and Custom events
- **Study Statistics**: View your weekly study time and sessions

### Creating Events

1. Click the **"New Event"** button
2. Fill in the event details
3. Choose where to save it:
   - **Custom Event (Local Only)**: Saved only in Study Planner
   - **Google Calendar**: Saved to both Study Planner and Google Calendar
   - **Outlook Calendar**: Saved to both Study Planner and Outlook Calendar
4. Click **"Create Event"**

### Managing Calendar Connections

1. Click the **Settings** icon in the top right
2. Under **Connected Calendars**, you can:
   - Connect or disconnect Google Calendar
   - Connect or disconnect Outlook Calendar
3. Adjust display and notification preferences

### Syncing Calendars

- Click the **"Sync Calendars"** button to manually sync
- The app automatically syncs when you first connect a calendar
- Events from the last 30 days and next 90 days are synced

## Project Structure

```
study-planner/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   │   └── ui/       # shadcn/ui components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API service layer
│   │   ├── store/        # Zustand state management
│   │   ├── types/        # TypeScript type definitions
│   │   ├── lib/          # Utility functions
│   │   ├── App.tsx       # Main app component
│   │   └── main.tsx      # Entry point
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
├── server/                # Node.js backend
│   ├── src/
│   │   ├── routes/       # API route handlers
│   │   ├── services/     # Business logic
│   │   ├── middleware/   # Express middleware
│   │   ├── utils/        # Helper functions
│   │   ├── types/        # TypeScript types
│   │   └── index.ts      # Server entry point
│   ├── package.json
│   └── tsconfig.json
│
├── prisma/
│   └── schema.prisma     # Database schema
│
├── docker-compose.yml    # PostgreSQL setup
└── README.md
```

## API Endpoints

### Authentication
- `GET /api/auth/google` - Initiate Google OAuth flow
- `GET /api/auth/google/callback` - Google OAuth callback
- `GET /api/auth/microsoft` - Initiate Microsoft OAuth flow
- `GET /api/auth/microsoft/callback` - Microsoft OAuth callback
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/disconnect/google` - Disconnect Google account
- `POST /api/auth/disconnect/microsoft` - Disconnect Microsoft account

### Calendar
- `POST /api/calendar/sync` - Sync calendars
- `GET /api/calendar/events` - Get all events (with filters)
- `GET /api/calendar/events/:id` - Get single event
- `POST /api/calendar/events` - Create new event
- `PUT /api/calendar/events/:id` - Update event
- `DELETE /api/calendar/events/:id` - Delete event
- `GET /api/calendar/sync-logs` - Get sync history

### Study Sessions
- `GET /api/study-sessions` - Get all study sessions
- `GET /api/study-sessions/stats` - Get study statistics
- `POST /api/study-sessions` - Create study session
- `PUT /api/study-sessions/:id` - Update study session
- `DELETE /api/study-sessions/:id` - Delete study session

### Preferences
- `GET /api/preferences` - Get user preferences
- `PUT /api/preferences` - Update user preferences

## Database Schema

### Models
- **User**: User accounts with OAuth tokens
- **UserPreferences**: User settings and preferences
- **Event**: Calendar events from all sources
- **StudySession**: Study session tracking
- **SyncLog**: Calendar synchronization history

See `prisma/schema.prisma` for the complete schema.

## Development

### Running Tests

```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test
```

### Building for Production

```bash
# Build backend
cd server
npm run build

# Build frontend
cd client
npm run build
```

### Database Management

```bash
# Create a new migration
npx prisma migrate dev --name <migration-name>

# Open Prisma Studio (database GUI)
npx prisma studio

# Reset database (caution!)
npx prisma migrate reset
```

## Troubleshooting

### Database Connection Issues
- Ensure Docker is running: `docker ps`
- Check PostgreSQL logs: `docker-compose logs postgres`
- Verify DATABASE_URL in `.env`

### OAuth Authentication Fails
- Verify redirect URIs match exactly (including http/https)
- Check that API credentials are correct
- Ensure required API permissions are granted
- Clear browser cookies and try again

### Calendar Sync Issues
- Check sync logs in the database or via API
- Verify OAuth tokens haven't expired
- Re-authenticate if necessary

### Port Already in Use
- Backend (5000): `lsof -i :5000` and kill the process
- Frontend (3000): `lsof -i :3000` and kill the process
- PostgreSQL (5432): Ensure no other PostgreSQL instances are running

## Security Notes

⚠️ **Important Security Considerations:**

1. **Never commit `.env` files** - They contain sensitive credentials
2. **Change default secrets** - Update `SESSION_SECRET` and `JWT_SECRET` in production
3. **Use HTTPS** - Always use HTTPS in production
4. **Secure OAuth tokens** - Tokens are stored encrypted in the database
5. **Rate limiting** - The API includes rate limiting to prevent abuse
6. **CORS configuration** - Properly configure CORS_ORIGIN for production

## Future Enhancements

- [ ] Add iCal/CalDAV support for more calendar services
- [ ] Implement real-time sync with WebSockets
- [ ] Add study recommendations based on deadlines
- [ ] Implement conflict detection for overlapping events
- [ ] Add mobile app (React Native)
- [ ] Export study statistics to PDF/CSV
- [ ] Add collaboration features for study groups
- [ ] Implement push notifications
- [ ] Add dark mode theme
- [ ] Support for recurring events

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -am 'Add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

If you encounter any issues or have questions:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review existing issues on GitHub
3. Create a new issue with detailed information

## Acknowledgments

- Built with [React](https://reactjs.org/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Calendar view powered by [FullCalendar](https://fullcalendar.io/)
- Database management with [Prisma](https://www.prisma.io/)

---

**Happy studying! 📚✨**
