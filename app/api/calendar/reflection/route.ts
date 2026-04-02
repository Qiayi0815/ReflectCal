import { NextRequest, NextResponse } from 'next/server'
import { CalendarEvent } from '@/types'

type ReflectionStatus = 'not-started' | 'completed' | 'partially-completed'

interface ReflectionPayload {
  eventId: string
  goal?: string
  reflection?: string
  completionStatus?: ReflectionStatus
  event?: CalendarEvent
}

const normalizeDescription = (existing = '', payload: ReflectionPayload) => {
  const parts = [existing.trim()]

  if (payload.goal) {
    parts.push(`ReflectCal goal: ${payload.goal}`)
  }
  if (payload.reflection) {
    parts.push(`ReflectCal reflection: ${payload.reflection}`)
  }
  if (payload.completionStatus) {
    parts.push(`ReflectCal status: ${payload.completionStatus}`)
  }

  return parts.filter(Boolean).join('\n\n')
}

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

async function updateGoogleEvent(payload: ReflectionPayload) {
  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary'
  const eventId = payload.eventId

  if (!eventId) {
    throw new Error('Missing eventId')
  }

  const eventUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`

  let token = await getGoogleAccessToken()

  const createEventHeaders = (accessToken: string) => ({
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/json',
  })

  let eventRes = await fetch(eventUrl, { headers: createEventHeaders(token) })
  if (eventRes.status === 401) {
    token = await refreshGoogleAccessToken()
    eventRes = await fetch(eventUrl, { headers: createEventHeaders(token) })
  }

  if (!eventRes.ok) {
    const text = await eventRes.text()
    throw new Error(`Google fetch event failed (${eventRes.status}): ${text}`)
  }

  const existingEvent = await eventRes.json()

  const updatedDescription = normalizeDescription(existingEvent.description || '', payload)

  const patchBody = {
    summary: existingEvent.summary ?? payload.event?.title ?? 'ReflectCal event',
    description: updatedDescription,
    start: existingEvent.start,
    end: existingEvent.end,
    location: existingEvent.location || payload.event?.location,
    extendedProperties: {
      private: {
        reflectcal_goal: payload.goal || '',
        reflectcal_reflection: payload.reflection || '',
        reflectcal_status: payload.completionStatus || '',
      },
    },
  }

  let patchRes = await fetch(eventUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(patchBody),
  })

  if (patchRes.status === 401) {
    token = await refreshGoogleAccessToken()
    patchRes = await fetch(eventUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patchBody),
    })
  }

  if (!patchRes.ok) {
    const text = await patchRes.text()
    throw new Error(`Google patch event failed (${patchRes.status}): ${text}`)
  }

  return patchRes.json()
}

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as ReflectionPayload

    if (!payload.eventId) {
      return NextResponse.json({ error: 'Missing eventId' }, { status: 400 })
    }

    try {
      const updated = await updateGoogleEvent(payload)
      return NextResponse.json({ success: true, updated })
    } catch (err: any) {
      console.warn('Google Calendar sync failed:', err.message ?? err)
      // Degrade gracefully if write is not possible
      return NextResponse.json({ success: false, error: err.message }, { status: 503 })
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message ?? 'Invalid payload' }, { status: 400 })
  }
}
