# TimeFlow Setup Guide

This guide will help you get TimeFlow up and running locally and deployed to production.

## Quick Start (5 minutes)

### 1. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd timeflow

# Install dependencies
npm install
# or if using Bun
bun install
```

### 2. Start Development Server

```bash
npm run dev
# or
bun run dev
```

The app will be available at `http://localhost:5173`

### 3. Log In

1. Open `http://localhost:5173` in your browser
2. Click "Continue with Google"
3. Complete the Google OAuth flow
4. You'll be redirected to the tracker page

### 4. Start Tracking Time!

- Select a date using the calendar picker
- Fill out the activity form (name, duration, category)
- Click "Add Activity"
- View your activities in the list
- Navigate to Dashboard to see analytics

## Development Setup Details

### Prerequisites

- **Node.js 18+** or **Bun 1.0+**
- **Modern web browser** (Chrome, Firefox, Safari, Edge)
- **Google account** (for authentication)

### Environment

The app uses Cloudflare's local development environment:
- **Vite dev server** runs on `http://localhost:5173`
- **Database**: Local D1 (SQLite) instance
- **Workers**: Local Cloudflare Workers runtime

### File Structure Overview

```
src/
├── react-app/          # Frontend React application
│   ├── components/     # Reusable UI components
│   ├── pages/          # Page components (routes)
│   ├── App.tsx         # Root component with routing
│   └── main.tsx        # React entry point
├── worker/             # Backend Hono API
│   └── index.ts        # API routes and middleware
└── shared/             # Shared TypeScript types
    └── types.ts        # Zod schemas and types
```

## Database Setup

### Automatic Migrations

Database migrations run automatically when you start the dev server. The migration creates the `activities` table with proper indexes.

### Manual Migration

If needed, you can run migrations manually:

```bash
npx wrangler d1 migrations apply DB
```

### Viewing the Database

To inspect your local database:

```bash
npx wrangler d1 execute DB --local --command="SELECT * FROM activities"
```

### Resetting the Database

To start fresh:

```bash
# Delete the local database file
rm -rf .wrangler/state/v3/d1

# Restart dev server to recreate
npm run dev
```

## Seeding Sample Data

### Using the Seed Script

1. Start the dev server:
```bash
npm run dev
```

2. Log in to the app at `http://localhost:5173`

3. Get your session token:
   - Open browser DevTools (F12)
   - Go to Application > Cookies
   - Find `mocha_session_token` and copy its value

4. Edit `scripts/seed.ts` and replace `SESSION_TOKEN`:
```typescript
const SESSION_TOKEN = "your_actual_token_here";
```

5. Run the seed script:
```bash
npx tsx scripts/seed.ts
# or
bun run scripts/seed.ts
```

This will create sample activities for the past 7 days.

### Manual Data Entry

You can also manually add activities through the UI:
1. Navigate to the Tracker page
2. Select a date
3. Fill in the activity form
4. Click "Add Activity"

## Authentication Setup

### How Authentication Works

1. User clicks "Continue with Google"
2. App requests OAuth redirect URL from Mocha Users Service
3. User completes Google OAuth flow
4. Google redirects back to `/auth/callback?code=...`
5. App exchanges code for session token
6. Session token stored in HTTP-only cookie
7. Future requests include cookie for authentication

### Troubleshooting Login

If you can't log in:

1. **Check console for errors**: Open browser DevTools (F12) > Console
2. **Clear cookies**: DevTools > Application > Cookies > Clear all
3. **Try incognito mode**: Rules out extension conflicts
4. **Enable third-party cookies**: Some browsers block these by default
5. **Check CORS**: The dev server should handle this automatically

## API Testing

### Using cURL

Test endpoints directly:

```bash
# Get activities (requires session token from cookie)
curl -X GET "http://localhost:5173/api/activities?date=2025-12-09" \
  -H "Cookie: mocha_session_token=YOUR_TOKEN"

# Create activity
curl -X POST "http://localhost:5173/api/activities" \
  -H "Content-Type: application/json" \
  -H "Cookie: mocha_session_token=YOUR_TOKEN" \
  -d '{
    "activity_name": "Test Activity",
    "duration_minutes": 60,
    "category": "Work",
    "date": "2025-12-09"
  }'
```

### Using Browser DevTools

1. Open the app in your browser
2. Press F12 to open DevTools
3. Go to Network tab
4. Perform actions in the app
5. Inspect the API requests and responses

## Common Development Tasks

### Adding a New Component

1. Create file in `src/react-app/components/YourComponent.tsx`
2. Follow existing component patterns
3. Use Tailwind for styling
4. Import and use in pages or other components

### Adding a New API Route

1. Open `src/react-app/worker/index.ts`
2. Add new route using Hono syntax
3. Use `authMiddleware` for protected routes
4. Follow RESTful conventions

### Adding a New Page

1. Create file in `src/react-app/pages/YourPage.tsx`
2. Add route in `src/react-app/App.tsx`
3. Add navigation link in `Navbar.tsx` if needed

### Updating Types

1. Edit Zod schemas in `src/shared/types.ts`
2. TypeScript types are auto-derived from schemas
3. Both frontend and backend have access to these types

## Production Deployment

### Deploy via Mocha

1. Ensure you're logged into Mocha
2. Click "Deploy" in the Mocha interface
3. Wait for deployment to complete
4. Your app will be live at your Mocha URL

### What Gets Deployed

- React app (built with Vite)
- Hono API backend
- Database migrations
- Environment variables/secrets

### Post-Deployment

1. **Test authentication**: Log in with Google
2. **Create activities**: Verify data persistence
3. **Check analytics**: Ensure charts render
4. **Test mobile**: Verify responsive design

### Monitoring

After deployment:
- Check Cloudflare Workers analytics
- Monitor error rates
- Review performance metrics
- Check database query performance

## Performance Optimization

### Frontend

- Components are code-split by route
- Charts use react-chartjs-2 (optimized)
- Images use external CDN (Unsplash/Pexels)
- Tailwind purges unused CSS in production

### Backend

- D1 queries use indexes for performance
- Session tokens cached at the edge
- API responses are minimal (no over-fetching)

### Best Practices

1. **Lazy load components**: Use React.lazy() for large components
2. **Memoize expensive operations**: Use useMemo and useCallback
3. **Optimize images**: Use appropriate sizes and formats
4. **Minimize bundle size**: Keep dependencies lean

## Troubleshooting Guide

### Dev Server Won't Start

```bash
# Clear cache and reinstall
rm -rf node_modules .vite
npm install
npm run dev
```

### TypeScript Errors

```bash
# Check for type errors
npx tsc --noEmit

# Common fixes:
# - Update imports to use @/ alias
# - Ensure types are exported/imported correctly
# - Check Zod schema definitions
```

### Database Errors

```bash
# Reset database
rm -rf .wrangler/state/v3/d1
npm run dev

# Check migrations
npx wrangler d1 migrations list DB --local
```

### Build Errors

```bash
# Clean build
rm -rf dist
npx vite build

# Check for:
# - Missing dependencies
# - TypeScript errors
# - Invalid imports
```

## Next Steps

Now that you have TimeFlow running:

1. **Explore the code**: Understand the component structure
2. **Customize categories**: Edit CATEGORIES in ActivityForm.tsx
3. **Add features**: Implement goals, reminders, or AI suggestions
4. **Improve analytics**: Add more chart types or metrics
5. **Deploy**: Share your app with others

## Getting Help

- **Documentation**: Check README.md for detailed info
- **Code comments**: Most files have explanatory comments
- **Mocha docs**: https://docs.getmocha.com
- **Community**: Join Mocha Discord or forums

Happy time tracking! 🚀
