'use client'

import { useState, useEffect } from 'react'
import { AgentInsights } from '../types'
import { getTodaysEvents } from '../lib/mockData'
import { getAgentInsights } from '../lib/agent'
import Link from 'next/link'

export function AgentInsightsView() {
  const [insights, setInsights] = useState<AgentInsights | null>(null)

  useEffect(() => {
    async function loadInsights() {
      const events = await getTodaysEvents()
      const transformedEvents = events.map(e => ({ event: e, note: e.note }))
      const agentInsights = getAgentInsights(transformedEvents)
      setInsights(agentInsights)
    }

    loadInsights()
  }, [])

  if (!insights) return <div>Loading insights...</div>

  return (
    <div className="space-y-8">
      <Link href="/" className="text-blue-600 hover:text-blue-800">← Back to Timeline</Link>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-2">Total Events</h3>
          <p className="text-3xl font-bold text-blue-600">{insights.totalEvents}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-2">Reflections Completed</h3>
          <p className="text-3xl font-bold text-green-600">{insights.completedReflections}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-2">Completion Rate</h3>
          <p className="text-3xl font-bold text-purple-600">{insights.completionRate.toFixed(1)}%</p>
        </div>
      </div>

      {/* Common Themes */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">🤖 Agent-Detected Themes</h3>
        <div className="flex flex-wrap gap-2">
          {insights.commonThemes.map((theme, index) => (
            <span key={index} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
              {theme}
            </span>
          ))}
        </div>
      </div>

      {/* Improvement Areas */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">🎯 Suggested Improvements</h3>
        <ul className="space-y-2">
          {insights.improvementAreas.map((area, index) => (
            <li key={index} className="flex items-start">
              <span className="text-orange-500 mr-2">•</span>
              <span>{area}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Weekly Progress Chart */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">📈 Weekly Progress</h3>
        <div className="space-y-4">
          {insights.weeklyProgress.map((week, index) => (
            <div key={index} className="flex items-center">
              <span className="w-20 text-sm font-medium">{week.week}</span>
              <div className="flex-1 bg-gray-200 rounded-full h-4 mx-4">
                <div
                  className="bg-green-500 h-4 rounded-full"
                  style={{ width: `${(week.completed / week.total) * 100}%` }}
                ></div>
              </div>
              <span className="w-16 text-sm text-right">
                {week.completed}/{week.total}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Agent Tips */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4 text-blue-800">💡 Agent Tips for Better Reflection</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded shadow-sm">
            <h4 className="font-medium text-blue-700 mb-2">Set Specific Goals</h4>
            <p className="text-sm text-gray-600">Clear, measurable goals lead to more meaningful reflections and better outcomes.</p>
          </div>
          <div className="bg-white p-4 rounded shadow-sm">
            <h4 className="font-medium text-blue-700 mb-2">Reflect Soon After</h4>
            <p className="text-sm text-gray-600">Capture your thoughts while they&apos;re fresh for more accurate insights.</p>
          </div>
          <div className="bg-white p-4 rounded shadow-sm">
            <h4 className="font-medium text-blue-700 mb-2">Track Patterns</h4>
            <p className="text-sm text-gray-600">Look for recurring themes in your events and reflections to identify growth opportunities.</p>
          </div>
          <div className="bg-white p-4 rounded shadow-sm">
            <h4 className="font-medium text-blue-700 mb-2">Celebrate Wins</h4>
            <p className="text-sm text-gray-600">Acknowledge what went well to build confidence and motivation.</p>
          </div>
        </div>
      </div>
    </div>
  )
}