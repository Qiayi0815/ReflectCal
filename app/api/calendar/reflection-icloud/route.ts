import { NextRequest, NextResponse } from 'next/server'
import { CalendarEvent } from '@/types'
import { updateICloudCalendarEvent } from '@/lib/caldav'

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

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as ReflectionPayload

    if (!payload.eventId) {
      return NextResponse.json({ error: 'Missing eventId' }, { status: 400 })
    }

    if (!payload.event) {
      return NextResponse.json({ error: 'Missing event data' }, { status: 400 })
    }

    const email = process.env.ICLOUD_EMAIL
    const appPassword = process.env.ICLOUD_APP_PASSWORD
    const calendarId = process.env.ICLOUD_CALENDAR_ID || 'primary'

    if (!email || !appPassword) {
      return NextResponse.json(
        { error: 'iCloud credentials not configured' },
        { status: 503 },
      )
    }

    try {
      const additionalNotes = normalizeDescription(payload.event.description || '', payload)

      const success = await updateICloudCalendarEvent(
        { email, appPassword },
        payload.event,
        additionalNotes,
        calendarId,
      )

      if (success) {
        return NextResponse.json({ success: true, updated: payload.event })
      } else {
        return NextResponse.json(
          { success: false, error: 'iCloud update failed' },
          { status: 503 },
        )
      }
    } catch (err: any) {
      console.warn('iCloud Calendar sync failed:', err.message ?? err)
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 503 },
      )
    }
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? 'Invalid payload' },
      { status: 400 },
    )
  }
}
