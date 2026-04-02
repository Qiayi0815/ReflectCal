'use client'

import { useState, useEffect } from 'react'
import { CalendarEvent, EventNote, GoalSuggestion, ReflectionPrompt } from '../types'
import { getTodaysEvents, getEventNote, saveEventNote } from '../lib/mockData'
import { generateGoalSuggestion, generateReflectionPrompts, generateEnhancedAISummary } from '../lib/agent'
import Link from 'next/link'

interface EventDetailProps {
  eventId: string
}

export function EventDetail({ eventId }: EventDetailProps) {
  const [event, setEvent] = useState<CalendarEvent | null>(null)
  const [note, setNote] = useState<EventNote | null>(null)
  const [goalSuggestion, setGoalSuggestion] = useState<GoalSuggestion | null>(null)
  const [reflectionPrompts, setReflectionPrompts] = useState<ReflectionPrompt[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadEvent() {
      const events = await getTodaysEvents()
      const foundEvent = events.find(e => e.id === eventId)
      if (foundEvent) {
        setEvent(foundEvent)
        setNote(foundEvent.note || { eventId, completionStatus: 'not-started' })
        setGoalSuggestion(generateGoalSuggestion(foundEvent))
        setReflectionPrompts(generateReflectionPrompts(foundEvent, foundEvent.note))
      }
      setIsLoading(false)
    }

    loadEvent()
  }, [eventId])

  const handleSave = async () => {
    if (note && event) {
      // Generate enhanced AI summary
      const aiSummary = generateEnhancedAISummary(note, event)
      const updatedNote = { ...note, aiSummary }
      setNote(updatedNote)
      saveEventNote(updatedNote)
      // Update reflection prompts based on new note
      setReflectionPrompts(generateReflectionPrompts(event, updatedNote))

      try {
        const syncPayload = {
          eventId: event.id,
          goal: updatedNote.goal,
          reflection: updatedNote.reflection,
          completionStatus: updatedNote.completionStatus,
          event: {
            id: event.id,
            title: event.title,
            startTime: event.startTime,
            endTime: event.endTime,
            location: event.location,
            description: event.description,
          },
        }

        // Try Google Calendar sync
        try {
          const googleResponse = await fetch('/api/calendar/reflection', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(syncPayload),
          })

          if (!googleResponse.ok) {
            console.warn('Google Calendar reflection sync failed', await googleResponse.text())
          }
        } catch (error) {
          console.warn('Google Calendar reflection sync failed', error)
        }

        // Try iCloud Calendar sync
        try {
          const icloudResponse = await fetch('/api/calendar/reflection-icloud', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(syncPayload),
          })

          if (!icloudResponse.ok) {
            console.warn('iCloud Calendar reflection sync failed', await icloudResponse.text())
          }
        } catch (error) {
          console.warn('iCloud Calendar reflection sync failed', error)
        }
      } catch (error) {
        console.warn('Calendar reflection sync failed', error)
      }
    }
  }

  if (isLoading) return <div>Loading...</div>
  if (!event) return <div>Event not found</div>

  return (
    <div className="container mx-auto px-4 py-8">
      <Link href="/" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">← Back to Timeline</Link>
      
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold mb-4">{event.title}</h1>
        <p className="text-gray-600 mb-2">
          {event.startTime.toLocaleString()} - {event.endTime.toLocaleString()}
        </p>
        {event.location && <p className="text-gray-500 mb-4">{event.location}</p>}

        <div className="space-y-6">
          {/* Completion Status */}
          <div>
            <label className="block text-sm font-medium mb-2">Completion Status</label>
            <select
              value={note?.completionStatus || 'not-started'}
              onChange={(e) => setNote(prev => prev ? { ...prev, completionStatus: e.target.value as any } : null)}
              className="border rounded px-3 py-2 w-full"
            >
              <option value="not-started">Not Started</option>
              <option value="completed">Completed</option>
              <option value="partially-completed">Partially Completed</option>
            </select>
          </div>

          {/* Agent Goal Suggestion */}
          {goalSuggestion && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-blue-800 mb-2">🤖 Agent Goal Suggestion</h3>
              <p className="text-blue-700 mb-2"><strong>Suggested Goal:</strong> {goalSuggestion.suggestedGoal}</p>
              <p className="text-blue-600 text-sm"><strong>Reasoning:</strong> {goalSuggestion.reasoning}</p>
              {!note?.goal && (
                <button
                  onClick={() => setNote(prev => prev ? { ...prev, goal: goalSuggestion.suggestedGoal } : null)}
                  className="mt-2 bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                >
                  Use This Goal
                </button>
              )}
            </div>
          )}

          {/* Before Event: Goal */}
          <div>
            <label className="block text-sm font-medium mb-2">Before Event: Goal / Intention</label>
            <textarea
              value={note?.goal || ''}
              onChange={(e) => setNote(prev => prev ? { ...prev, goal: e.target.value } : null)}
              placeholder="What do you hope to achieve in this event?"
              className="border rounded px-3 py-2 w-full h-24"
            />
          </div>

          {/* After Event: Reflection */}
          <div>
            <label className="block text-sm font-medium mb-2">After Event: Reflection / Outcome</label>
            <textarea
              value={note?.reflection || ''}
              onChange={(e) => setNote(prev => prev ? { ...prev, reflection: e.target.value } : null)}
              placeholder="How did the event go? What happened?"
              className="border rounded px-3 py-2 w-full h-24"
            />
            {/* Agent Reflection Prompts */}
            {reflectionPrompts.length > 0 && (
              <div className="mt-4 bg-green-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-green-800 mb-2">💭 Agent Reflection Prompts</h4>
                <div className="space-y-2">
                  {reflectionPrompts.map((prompt, index) => (
                    <div key={index} className="text-green-700">
                      <span className="font-medium">{prompt.category}:</span> {prompt.prompt}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AI Summary */}
          {note?.aiSummary && (
            <div>
              <label className="block text-sm font-medium mb-2">🤖 AI Summary & Insights</label>
              <div className="bg-gray-50 p-4 rounded space-y-3">
                <div>
                  <strong className="text-blue-700">Goal:</strong> {note.aiSummary.goal}
                </div>
                <div>
                  <strong className="text-green-700">Outcome:</strong> {note.aiSummary.outcome}
                </div>
                <div>
                  <strong className="text-orange-700">Improvement:</strong> {note.aiSummary.improvement}
                </div>
                {note.aiSummary.insights && note.aiSummary.insights.length > 0 && (
                  <div>
                    <strong className="text-purple-700">Key Insights:</strong>
                    <ul className="list-disc list-inside mt-1 space-y-1">
                      {note.aiSummary.insights.map((insight, index) => (
                        <li key={index} className="text-purple-600">{insight}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            onClick={handleSave}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Save Notes & Generate AI Summary
          </button>
        </div>
      </div>
    </div>
  )
}