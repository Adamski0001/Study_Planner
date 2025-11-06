# Google OAuth Authentication Fix

## Problem Description

The Study Planner application was experiencing a Google OAuth authentication error:
```
Error 400: invalid_request - Missing required parameter: redirect_uri
```

This error occurred when users clicked "Connect Google Calendar" and tried to authenticate with Google.

## Root Cause

The primary issue was **missing environment variables**. The application had only `.env.example` files but no actual `.env` files in either the server or client directories. This meant:

1. The Google OAuth2Client was being initialized with `undefined` values for:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REDIRECT_URI`

2. When the OAuth URL was generated (in `server/src/services/googleCalendar.ts:27`), it didn't include the `redirect_uri` parameter because the OAuth2Client didn't have a valid redirect URI configured.

## Changes Made

### 1. Created Server Environment File (`server/.env`)

Added the following environment variables with correct values.

**Note:** Replace the placeholder values with your actual credentials from Google Cloud Console. See the "Google Cloud Console Configuration" section below for setup instructions.

```env
# Database
DATABASE_URL="postgresql://study_planner:study_planner_password@localhost:5432/study_planner"

# Server
PORT=5000
NODE_ENV=development

# Session secret
SESSION_SECRET=your-super-secret-session-key-change-this-in-production

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id-from-google-cloud-console
GOOGLE_CLIENT_SECRET=your-google-client-secret-from-google-cloud-console
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Microsoft OAuth
MICROSOFT_CLIENT_ID=your-microsoft-client-id
MICROSOFT_CLIENT_SECRET=your-microsoft-client-secret
MICROSOFT_REDIRECT_URI=http://localhost:5000/api/auth/microsoft/callback
MICROSOFT_TENANT_ID=common

# Frontend URL
FRONTEND_URL=http://localhost:3000

# CORS
CORS_ORIGIN=http://localhost:3000
```

### 2. Created Client Environment File (`client/.env`)

```env
VITE_API_URL=http://localhost:5000
```

## How the OAuth Flow Works

### Current Implementation

1. **User clicks "Connect Google Calendar"** (frontend)
   - Location: `client/src/pages/LandingPage.tsx:8`
   - Redirects to: `http://localhost:5000/api/auth/google`

2. **Backend initiates OAuth** (backend)
   - Route: `server/src/routes/auth.ts:14-17`
   - Calls: `GoogleCalendarService.getAuthUrl()`
   - Location: `server/src/services/googleCalendar.ts:19-32`
   - Generates Google OAuth URL with:
     - `client_id` from GOOGLE_CLIENT_ID
     - `redirect_uri` = `http://localhost:5000/api/auth/google/callback`
     - `scope` = calendar and userinfo permissions
     - `access_type` = offline (to get refresh token)
     - `prompt` = consent (to ensure refresh token is provided)

3. **User signs in with Google**
   - Google redirects back to: `http://localhost:5000/api/auth/google/callback?code=...`

4. **Backend handles callback**
   - Route: `server/src/routes/auth.ts:19-85`
   - Exchanges code for tokens
   - Fetches user info
   - Creates/updates user in database
   - Generates JWT token
   - Sets auth cookie
   - Triggers initial calendar sync
   - Redirects to: `http://localhost:3000/dashboard?auth=success`

## Google Cloud Console Configuration

For the OAuth flow to work, you MUST configure the following settings in Google Cloud Console:

### 1. Enable APIs
- Google Calendar API
- Google People API (or Google+ API for userinfo)

### 2. OAuth 2.0 Client ID Configuration

**Authorized JavaScript origins:**
```
http://localhost:3000
http://localhost:5000
```

**Authorized redirect URIs:**
```
http://localhost:5000/api/auth/google/callback
```

### 3. OAuth Consent Screen
- Set up the OAuth consent screen with required scopes:
  - `.../auth/calendar.readonly`
  - `.../auth/calendar.events`
  - `.../auth/userinfo.email`
  - `.../auth/userinfo.profile`

## Security Considerations

### Production Deployment

When deploying to production, you MUST:

1. **Update Environment Variables:**
   - Change `SESSION_SECRET` to a strong random string
   - Change `JWT_SECRET` to a strong random string
   - Update `FRONTEND_URL` to your production domain (e.g., `https://study-planner.com`)
   - Update `CORS_ORIGIN` to your production domain
   - Update `GOOGLE_REDIRECT_URI` to your production callback URL

2. **Update Google Cloud Console:**
   - Add production domain to Authorized JavaScript origins
   - Add production callback URL to Authorized redirect URIs
   - Example: `https://api.study-planner.com/api/auth/google/callback`

3. **Enable HTTPS:**
   - The current configuration uses `secure: false` cookies for development
   - In production, cookies should be secure (HTTPS only)
   - This is automatically handled in `server/src/utils/auth.ts:20` based on `NODE_ENV`

4. **Review Scopes:**
   - Ensure you only request the minimum required scopes
   - Current scopes are appropriate for calendar integration

## Testing the Fix

### Prerequisites
1. Backend server running on `http://localhost:5000`
2. Frontend server running on `http://localhost:3000`
3. PostgreSQL database running and accessible
4. Google Cloud Console properly configured (see above)

### Test Steps

1. **Start the backend:**
   ```bash
   cd server
   npm install
   npm run dev
   ```

2. **Start the frontend:**
   ```bash
   cd client
   npm install
   npm run dev
   ```

3. **Test OAuth Flow:**
   - Open browser to `http://localhost:3000`
   - Click "Connect with Google" button
   - You should be redirected to Google sign-in page (no error)
   - Sign in with your Google account
   - Grant permissions when prompted
   - You should be redirected back to `http://localhost:3000/dashboard?auth=success`
   - Check that you're logged in and calendar events are syncing

4. **Verify in Browser DevTools:**
   - Check Network tab for successful API calls
   - Check Application > Cookies for `token` cookie
   - Check Console for any errors

### Expected Behavior

✅ **Success indicators:**
- No "Missing required parameter: redirect_uri" error
- Google OAuth consent screen loads properly
- After authorization, redirect back to dashboard
- User is logged in (has auth cookie)
- Calendar events start syncing in background

❌ **If you still see errors:**
- Verify `.env` files exist and have correct values
- Check Google Cloud Console configuration
- Verify both servers are running
- Check server logs for detailed error messages

## Code Structure

### Key Files

**Backend OAuth Implementation:**
- `server/src/services/googleCalendar.ts` - Google OAuth2 client setup and API calls
- `server/src/routes/auth.ts` - OAuth routes and callback handling
- `server/src/utils/auth.ts` - JWT token generation and cookie management
- `server/src/index.ts` - Server setup, CORS, and middleware

**Frontend Integration:**
- `client/src/pages/LandingPage.tsx` - OAuth initiation buttons
- `client/src/services/api.ts` - API client and auth URL generation

### Architecture Notes

- The application uses **Google's OAuth 2.0** library directly (not Passport.js)
- Authentication is handled via **JWT tokens** stored in **HTTP-only cookies**
- CORS is properly configured to allow credentials (cookies) between domains
- The backend automatically refreshes expired tokens using the refresh token

## Troubleshooting

### Error: "Access blocked: This app's request is invalid"
**Solution:** Update Google Cloud Console authorized redirect URIs to include `http://localhost:5000/api/auth/google/callback`

### Error: "redirect_uri_mismatch"
**Solution:** Ensure the GOOGLE_REDIRECT_URI in `.env` exactly matches the URI configured in Google Cloud Console

### Error: "invalid_client"
**Solution:** Verify GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are correct and from the same OAuth 2.0 client

### Error: 403 or CORS errors
**Solution:** Check that CORS_ORIGIN is set to `http://localhost:3000` and the server is using `credentials: true`

### Calendar not syncing
**Solution:**
1. Check that Google Calendar API is enabled in Google Cloud Console
2. Verify the user granted calendar permissions during OAuth
3. Check server logs for sync errors
4. Ensure database connection is working

## Additional Notes

- The OAuth flow requests `offline` access to obtain a refresh token
- Refresh tokens are stored in the database and used to refresh expired access tokens
- Initial calendar sync is triggered automatically after successful authentication
- The app syncs events from 30 days ago to 90 days in the future
- Maximum 250 events are synced per sync operation
