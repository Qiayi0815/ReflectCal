fetch('/api/calendar')
  .then(r => r.json())
  .then(events => console.log('Events:', events))# iCloud Calendar Integration (CalDAV)

ReflectCal now supports **bidirectional sync** with both Google Calendar and Apple iCloud Calendar using CalDAV protocol.

## Setup Instructions

### 1. Generate an Apple App-Specific Password

1. Visit [https://appleid.apple.com/account/security](https://appleid.apple.com/account/security)
2. Sign in with your Apple ID
3. Under the **"Security"** section, find **"App-Specific Passwords"**
4. Click **"Generate app-specific password"**
5. Choose **"Other App"** from the dropdown
6. Name it: `ReflectCal`
7. Click **"Generate"**
8. Copy the generated password (it will look like: `xxxx-xxxx-xxxx-xxxx`)

> ⚠️ **Important:** Never share or commit this app-specific password. It's different from your Apple ID password and provides limited access only to calendar data.

### 2. Add Credentials to `.env.local`

Update your `.env.local` file with your iCloud credentials:

```env
ICLOUD_EMAIL=your_apple_id@icloud.com
ICLOUD_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx
ICLOUD_CALENDAR_ID=primary
```

- **ICLOUD_EMAIL**: Your iCloud email (usually ends with @icloud.com)
- **ICLOUD_APP_PASSWORD**: The app-specific password you generated above
- **ICLOUD_CALENDAR_ID**: Use `primary` for your main calendar, or a specific calendar ID

### 3. Restart the App

```bash
npm run dev
```

The app will now automatically:
- Fetch events from your iCloud calendar
- Sync your reflections and notes back to iCloud events

## How It Works

### Reading Events from iCloud

When you open ReflectCal:

1. The app checks for credentials in this order:
   - Google Calendar (GOOGLE_ACCESS_TOKEN)
   - iCloud Calendar (ICLOUD_EMAIL)
   - Mock local data (fallback)

2. If iCloud is configured, it connects via CalDAV protocol and fetches today's events

3. Events are displayed in the same timeline UI as Google Calendar events

### Writing Reflections Back to iCloud

When you save your notes and reflection on an event:

1. ReflectCal calls `/api/calendar/reflection-icloud`
2. Your goal, reflection, and completion status are added to the event description
3. Changes are synchronized back to your iCloud calendar within seconds

### CalDAV Endpoints

Your iCloud calendar is accessible via CalDAV:

- **Host**: `caldav.icloud.com`
- **Protocol**: WebDAV over HTTPS (Basic Auth)
- **Calendar Path**: `/151349/{username}/calendars/calendar/`

The app uses the [ical.js](https://www.npmjs.com/package/ical.js) library to parse and format iCalendar data.

## Dual Calendar Support

ReflectCal can sync with **both Google Calendar and iCloud Calendar simultaneously**:

- Reflections are synced to whichever calendar provides the events
- If you're using multiple calendars, configure the one you want to sync

### Example: Use Google Calendar to fetch, iCloud to write reflections

```env
# Fetch events from Google Calendar
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_ACCESS_TOKEN=...
GOOGLE_REFRESH_TOKEN=...
GOOGLE_CALENDAR_ID=qiayi.zha@gmail.com

# Write reflections to iCloud Calendar (fallback)
ICLOUD_EMAIL=your_id@icloud.com
ICLOUD_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx
```

In this setup, Google Calendar is prioritized for reading, but iCloud routes are still available.

## Troubleshooting

### "CalDAV PROPFIND failed: 401"
- ❌ Your app-specific password is incorrect
- ✅ Double-check the password in Apple ID settings
- ✅ Make sure you generated an app-specific password (not your main password)

### "Missing iCloud credentials"
- ❌ ICLOUD_EMAIL or ICLOUD_APP_PASSWORD is not set
- ✅ Update `.env.local` with both values
- ✅ Restart the dev server with `npm run dev`

### "No events showing"
- ❌ The calendar fetch succeeded but no events were found
- ✅ Make sure your iCloud calendar has events for today
- ✅ Check the browser console for CalDAV parse errors

### "Reflection sync failed"
- ❌ The write attempt to iCloud failed
- ✅ This might be a temporary network issue—try again
- ✅ Check that your app-specific password hasn't expired or been revoked

## Security

- **App-specific passwords** are more secure than your main Apple ID password
- ReflectCal **never stores** your plaintext credentials in git
- Credentials are only used for CalDAV API calls (read/write)
- Consider revoking the app-specific password if you stop using ReflectCal

## API Routes

### GET `/api/calendar`
Fetches today's calendar events from Google Calendar or iCloud Calendar.

**Response:**
```json
[
  {
    "id": "event-123",
    "title": "Team Meeting",
    "startTime": "2026-04-01T09:00:00Z",
    "endTime": "2026-04-01T10:00:00Z",
    "location": "Zoom",
    "description": "Weekly sync"
  }
]
```

### POST `/api/calendar/reflection-icloud`
Syncs reflection notes back to an iCloud calendar event.

**Request:**
```json
{
  "eventId": "event-123",
  "goal": "Discuss project status",
  "reflection": "Great discussion, all blockers resolved",
  "completionStatus": "completed",
  "event": { ... }
}
```

**Response:**
```json
{
  "success": true,
  "updated": { ... }
}
```

## Next Steps

✅ Configure your iCloud credentials in `.env.local`  
✅ Restart the app: `npm run dev`  
✅ Your events should now sync across ReflectCal and iCloud Calendar  
✅ Add goals before events, reflections and notes after  
✅ Click "Save Notes" to sync back to iCloud  

Happy reflecting! 🎯
