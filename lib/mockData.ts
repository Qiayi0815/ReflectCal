import { CalendarEvent, EventNote, EventWithNotes } from '../types'
import { generateEnhancedAISummary } from './agent'

// Mock source calendar events (for fallback and local dev)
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

// Local note store (in-memory, replace with persistent with DB later)
const mockNotes: Record<string, EventNote> = {
  '1': {
    eventId: '1',
    goal: 'Discuss progress and blockers',
    reflection: 'Good discussion, identified key issues',
    completionStatus: 'completed',
    aiSummary: generateEnhancedAISummary(
      {
        eventId: '1',
        goal: 'Discuss progress and blockers',
        reflection: 'Good discussion, identified key issues',
        completionStatus: 'completed',
      },
      localMockEvents[0],
    ),
  },
  '2': {
    eventId: '2',
    goal: 'Present project updates to client',
    completionStatus: 'partially-completed',
  },
}

function mergeEventsWithNotes(events: CalendarEvent[]): EventWithNotes[] {
  return events.map(event => ({
    ...event,
    note: mockNotes[event.id],
  }))
}

export async function fetchCalendarEvents(): Promise<CalendarEvent[]> {
  try {
    const res = await fetch('/api/calendar', { cache: 'no-store' })
    if (!res.ok) {
      throw new Error(`API calendar fetch failed ${res.status}`)
    }
    const data = await res.json()
    if (!Array.isArray(data)) {
      throw new Error('Invalid calendar data from API')
    }

    return data.map((item: any): CalendarEvent => ({
      id: item.id,
      title: item.title,
      startTime: new Date(item.startTime),
      endTime: new Date(item.endTime),
      location: item.location,
      description: item.description,
    }))
  } catch (error) {
    console.warn('Calendar API fetch failed, using local mock data', error)
    return localMockEvents
  }
}

export async function getTodaysEvents(): Promise<EventWithNotes[]> {
  const events = await fetchCalendarEvents()
  return mergeEventsWithNotes(events)
}

export function getEventNote(eventId: string): EventNote | undefined {
  return mockNotes[eventId]
}

export function saveEventNote(note: EventNote): void {
  mockNotes[note.eventId] = note
}
