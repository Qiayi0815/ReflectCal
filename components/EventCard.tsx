'use client'

import { EventWithNotes } from '../types'
import Link from 'next/link'

interface EventCardProps {
  event: EventWithNotes
}

export function EventCard({ event }: EventCardProps) {
  const hasGoal = !!event.note?.goal
  const hasReflection = !!event.note?.reflection

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <h3 className="text-lg font-medium">{event.title}</h3>
          <p className="text-sm text-gray-600">
            {event.startTime.toLocaleTimeString()} - {event.endTime.toLocaleTimeString()}
          </p>
          {event.location && (
            <p className="text-sm text-gray-500">{event.location}</p>
          )}
        </div>
        <div className="flex items-center space-x-2 text-sm">
          <span className={`px-2 py-1 rounded ${hasGoal ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
            Goal: {hasGoal ? '✓' : '✗'}
          </span>
          <span className={`px-2 py-1 rounded ${hasReflection ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
            Reflection: {hasReflection ? '✓' : '✗'}
          </span>
        </div>
      </div>
      <div className="mt-4">
        <Link
          href={`/event/${event.id}`}
          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
        >
          View Details →
        </Link>
      </div>
    </div>
  )
}