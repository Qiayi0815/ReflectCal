import { CalendarEvent } from '@/types'
import ICAL from 'ical.js'

/**
 * CalDAV utility for iCloud calendar integration
 * Uses WebDAV protocol with Basic Authentication
 */

const ICLOUD_CALDAV_HOST = 'caldav.icloud.com'

interface CalDAVCredentials {
  email: string
  appPassword: string
}

function getBasicAuthHeader(credentials: CalDAVCredentials): string {
  const auth = `${credentials.email}:${credentials.appPassword}`
  return `Basic ${Buffer.from(auth).toString('base64')}`
}

function getCalendarUrl(credentials: CalDAVCredentials, calendarId: string = 'primary'): string {
  const username = credentials.email.split('@')[0]
  const principal = `https://${ICLOUD_CALDAV_HOST}/151349/${username}/calendars/`
  
  if (calendarId === 'primary') {
    return `${principal}calendar/`
  }
  
  return `${principal}${calendarId}/`
}

function parseICalToCalendarEvent(icalData: string): CalendarEvent | null {
  try {
    const jcalData = ICAL.parse(icalData)
    const component = new ICAL.Component(jcalData)
    const vevent = component.getFirstSubcomponent('vevent')
    
    if (!vevent) return null
    
    const id = vevent.getFirstPropertyValue('uid') as string || `ical-${Date.now()}`
    const title = vevent.getFirstPropertyValue('summary') as string || 'Untitled'
    const description = vevent.getFirstPropertyValue('description') as string | undefined
    const location = vevent.getFirstPropertyValue('location') as string | undefined
    
    const startProp = vevent.getFirstPropertyValue('dtstart') as any
    const endProp = vevent.getFirstPropertyValue('dtend') as any
    
    let startTime = new Date()
    let endTime = new Date()
    
    if (startProp) {
      if (typeof startProp === 'object' && startProp.toJSDate) {
        startTime = new Date(startProp.toJSDate())
      } else if (startProp instanceof Date) {
        startTime = startProp
      } else {
        startTime = new Date(startProp.toString())
      }
    }
    
    if (endProp) {
      if (typeof endProp === 'object' && endProp.toJSDate) {
        endTime = new Date(endProp.toJSDate())
      } else if (endProp instanceof Date) {
        endTime = endProp
      } else {
        endTime = new Date(endProp.toString())
      }
    }
    
    return {
      id,
      title,
      startTime,
      endTime,
      location,
      description,
    }
  } catch (error) {
    console.error('Failed to parse iCal event:', error)
    return null
  }
}

function buildVCard(event: CalendarEvent, additionalNotes?: string): string {
  const startISO = event.startTime.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const endISO = event.endTime.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  
  const description = [event.description, additionalNotes].filter(Boolean).join('\n\n')
  const descriptionLine = description ? `DESCRIPTION:${description}\n` : ''
  const locationLine = event.location ? `LOCATION:${event.location}\n` : ''
  
  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ReflectCal//iCloud Sync//EN
BEGIN:VEVENT
UID:${event.id}@reflectcal.local
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z
DTSTART:${startISO}
DTEND:${endISO}
SUMMARY:${event.title}
${locationLine}${descriptionLine}END:VEVENT
END:VCALENDAR`
}

export async function fetchICloudCalendarEvents(
  credentials: CalDAVCredentials,
  calendarId: string = 'primary',
): Promise<CalendarEvent[]> {
  try {
    const url = getCalendarUrl(credentials, calendarId)
    const auth = getBasicAuthHeader(credentials)
    
    // Use PROPFIND to list events in calendar
    const response = await fetch(url, {
      method: 'PROPFIND',
      headers: {
        Authorization: auth,
        'Content-Type': 'application/xml',
        Depth: '1',
      },
      body: `<?xml version="1.0" encoding="utf-8"?>
<D:propfind xmlns:D="DAV:">
  <D:prop>
    <D:resourcetype/>
    <D:displayname/>
  </D:prop>
</D:propfind>`,
    })
    
    if (!response.ok) {
      console.error(`CalDAV PROPFIND failed: ${response.status}`)
      return []
    }
    
    const xmlResponse = await response.text()
    
    // Extract URLs from response - simplified parsing
    const eventUrls: string[] = []
    const resourceMatches = Array.from(xmlResponse.matchAll(/<D:href>([^<]+)<\/D:href>/g))
    
    for (const match of resourceMatches) {
      const href = match[1]
      if (href.endsWith('.ics') || href.includes('calendar')) {
        eventUrls.push(href.startsWith('http') ? href : url + href.split('/').pop())
      }
    }
    
    // Fetch individual events
    const events: CalendarEvent[] = []
    
    for (const eventUrl of eventUrls) {
      try {
        const eventRes = await fetch(eventUrl, {
          method: 'GET',
          headers: {
            Authorization: auth,
            Accept: 'text/calendar',
          },
        })
        
        if (eventRes.ok) {
          const icsData = await eventRes.text()
          const event = parseICalToCalendarEvent(icsData)
          if (event) {
            events.push(event)
          }
        }
      } catch (err) {
        console.warn(`Failed to fetch iCloud event ${eventUrl}:`, err)
      }
    }
    
    return events
  } catch (error) {
    console.error('Failed to fetch iCloud calendar events:', error)
    return []
  }
}

export async function updateICloudCalendarEvent(
  credentials: CalDAVCredentials,
  event: CalendarEvent,
  additionalNotes?: string,
  calendarId: string = 'primary',
): Promise<boolean> {
  try {
    const baseUrl = getCalendarUrl(credentials, calendarId)
    const eventUrl = `${baseUrl}${event.id}.ics`
    const auth = getBasicAuthHeader(credentials)
    
    const vcard = buildVCard(event, additionalNotes)
    
    // PUT request to create/update event
    const response = await fetch(eventUrl, {
      method: 'PUT',
      headers: {
        Authorization: auth,
        'Content-Type': 'text/calendar; charset=utf-8',
      },
      body: vcard,
    })
    
    if (response.ok || response.status === 201) {
      console.log(`iCloud event ${event.id} updated successfully`)
      return true
    }
    
    console.error(`iCloud event update failed: ${response.status}`)
    return false
  } catch (error) {
    console.error('Failed to update iCloud calendar event:', error)
    return false
  }
}

export async function createICloudCalendarEvent(
  credentials: CalDAVCredentials,
  event: CalendarEvent,
  calendarId: string = 'primary',
): Promise<boolean> {
  return updateICloudCalendarEvent(credentials, event, undefined, calendarId)
}
