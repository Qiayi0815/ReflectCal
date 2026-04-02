import { NextRequest, NextResponse } from 'next/server'
import { CalendarEvent } from '../../../types'
import { fetchICloudCalendarEvents } from '../../../lib/caldav'

const toCalendarEvent = (item: any): CalendarEvent => ({
  id: item.id,
  title: item.summary || 'Untitled event',
  startTime: new Date(item.start?.dateTime ?? item.start?.date),
  endTime: new Date(item.end?.dateTime ?? item.end?.date),
  location: item.location,
  description: item.description,
})

const localMockEvents: CalendarEvent[] = [
  {
    id: '1',
    title: 'Team Standup',
    startTime: new Date(new Date().setHours(9, 0, 0, 0)),
    endTime: new Date(new Date().setHours(9, 30, 0, 0)),
    location: 'Conference Room A',
  },
  {
    id: '2',
    title: 'Client Meeting',
    startTime: new Date(new Date().setHours(14, 0, 0, 0)),
    endTime: new Date(new Date().setHours(15, 0, 0, 0)),
    location: 'Zoom',
  },
  {
    id: '3',
    title: 'Project Review',
    startTime: new Date(new Date().setHours(16, 0, 0, 0)),
    endTime: new Date(new Date().setHours(17, 0, 0, 0)),
  },
]

async function refreshGoogleAccessToken() {
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET

  if (!refreshToken || !clientId || !clientSecret) {
    throw new Error('Missing refresh token credentials for Google OAuth')
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  })

  if (!tokenRes.ok) {
    const text = await tokenRes.text()
    throw new Error(`Google refresh token request failed (${tokenRes.status}): ${text}`)
  }

  const tokenData = await tokenRes.json()
  if (!tokenData.access_token) {
    throw new Error('No access_token in refresh token response')
  }

  process.env.GOOGLE_ACCESS_TOKEN = tokenData.access_token
  return tokenData.access_token
}

async function getGoogleAccessToken() {
  if (process.env.GOOGLE_ACCESS_TOKEN) {
    return process.env.GOOGLE_ACCESS_TOKEN
  }
  return refreshGoogleAccessToken()
}

async function fetchGoogleCalendar(): Promise<CalendarEvent[]> {
  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary'
  const timeMin = new Date().toISOString()
  const timeMax = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  let token = await getGoogleAccessToken()

  let res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  )

  if (res.status === 401) {
    token = await refreshGoogleAccessToken()
    res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      },
    )
  }

  if (!res.ok) {
    throw new Error(`Google Calendar request failed ${res.status}`)
  }

  const data = await res.json()
  return (data.items || []).map(toCalendarEvent)
}

async function fetchICloudCalendar(): Promise<CalendarEvent[]> {
  const email = process.env.ICLOUD_EMAIL
  const appPassword = process.env.ICLOUD_APP_PASSWORD
  const calendarId = process.env.ICLOUD_CALENDAR_ID || 'primary'

  if (!email || !appPassword) {
    console.warn('Missing iCloud credentials for CalDAV')
    return []
  }

  try {
    const events = await fetchICloudCalendarEvents(
      { email, appPassword },
      calendarId,
    )
    return events
  } catch (error) {
    console.error('iCloud calendar fetch failed:', error)
    return []
  }
}

export async function GET(request: NextRequest) {
  try {
    if (process.env.GOOGLE_ACCESS_TOKEN) {
      const events = await fetchGoogleCalendar()
      return NextResponse.json(events)
    }

    if (process.env.ICLOUD_EMAIL && process.env.ICLOUD_APP_PASSWORD) {
      const events = await fetchICloudCalendar()
      if (events.length > 0) {
        return NextResponse.json(events)
      }
    }

    // fallback local mock data
    return NextResponse.json(localMockEvents)
  } catch (error: any) {
    console.warn('Calendar API failure', error?.message ?? error)
    return NextResponse.json(localMockEvents)
  }
}
