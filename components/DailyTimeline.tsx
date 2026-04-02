'use client'

import { useEffect, useState } from 'react'
import { EventWithNotes } from '../types'
import { getTodaysEvents } from '../lib/mockData'
import { generateProactiveReminder } from '../lib/agent'
import { EventCard } from './EventCard'

export function DailyTimeline() {
  const [events, setEvents] = useState<EventWithNotes[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadEvents() {
      const todayEvents = await getTodaysEvents()
      setEvents(todayEvents)
      setLoading(false)
    }

    loadEvents()
  }, [])

  const reminders = events
    .map(event => ({ event, reminder: generateProactiveReminder(event, event.note) }))
    .filter(item => item.reminder !== null)
    .slice(0, 2)

  if (loading) {
    return <p className="text-gray-500">Loading your calendar events...</p>
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Today&apos;s Events</h2>

      {reminders.length > 0 && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
          <h3 className="text-sm font-medium text-yellow-800 mb-2">🔔 Agent Reminders</h3>
          <div className="space-y-2">
            {reminders.map((item, index) => (
              <p key={index} className="text-yellow-700 text-sm">{item.reminder}</p>
            ))}
          </div>
        </div>
      )}

      {events.length === 0 ? (
        <p className="text-gray-500">No events scheduled for today.</p>
      ) : (
        <div className="space-y-2">
          {events.map(event => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  )
}