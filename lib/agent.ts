import { CalendarEvent, EventNote } from '../types'

// Agent service for providing AI-powered suggestions and analysis

export interface GoalSuggestion {
  suggestedGoal: string
  reasoning: string
}

export interface ReflectionPrompt {
  prompt: string
  category: string
}

export interface AgentInsights {
  totalEvents: number
  completedReflections: number
  completionRate: number
  commonThemes: string[]
  improvementAreas: string[]
  weeklyProgress: { week: string; completed: number; total: number }[]
}

export function generateGoalSuggestion(event: CalendarEvent): GoalSuggestion {
  // Mock AI logic based on event title and type
  const title = event.title.toLowerCase()
  
  if (title.includes('meeting') || title.includes('standup')) {
    return {
      suggestedGoal: 'Share progress updates and identify any blockers or challenges',
      reasoning: 'Meetings are opportunities for collaboration and problem-solving'
    }
  } else if (title.includes('client') || title.includes('presentation')) {
    return {
      suggestedGoal: 'Deliver clear value proposition and address client needs effectively',
      reasoning: 'Client interactions focus on building relationships and demonstrating expertise'
    }
  } else if (title.includes('review') || title.includes('planning')) {
    return {
      suggestedGoal: 'Evaluate current status and plan actionable next steps',
      reasoning: 'Planning sessions benefit from structured goal-setting and clear outcomes'
    }
  } else {
    return {
      suggestedGoal: 'Achieve specific outcomes and learn from the experience',
      reasoning: 'Setting clear intentions helps maximize the value of any event'
    }
  }
}

export function generateReflectionPrompts(event: CalendarEvent, note?: EventNote): ReflectionPrompt[] {
  const prompts: ReflectionPrompt[] = []
  
  if (!note?.reflection) {
    prompts.push({
      prompt: 'What went well during this event?',
      category: 'Positive Outcomes'
    })
    prompts.push({
      prompt: 'What could have been improved?',
      category: 'Areas for Growth'
    })
  }
  
  if (note?.goal) {
    prompts.push({
      prompt: 'How well did you achieve your intended goal?',
      category: 'Goal Achievement'
    })
  }
  
  prompts.push({
    prompt: 'What did you learn that you can apply to future events?',
    category: 'Learning & Application'
  })
  
  return prompts
}

export function generateEnhancedAISummary(note: EventNote, event: CalendarEvent): {
  goal: string
  outcome: string
  improvement: string
  insights: string[]
} {
  const goal = note.goal ? 
    `Your goal was: "${note.goal}". This shows proactive planning for the ${event.title.toLowerCase()}.` :
    'No specific goal was set for this event, which may have limited focused outcomes.'
  
  const outcome = note.reflection ?
    `The event resulted in: ${note.reflection}. This indicates ${note.completionStatus === 'completed' ? 'successful execution' : 'partial completion'} of objectives.` :
    'No reflection was recorded, missing an opportunity for learning and improvement.'
  
  const improvement = note.completionStatus === 'completed' ?
    'Consider documenting specific metrics or key learnings to enhance future similar events.' :
    'Focus on breaking down goals into smaller, actionable steps for better completion rates.'
  
  const insights = []
  if (note.goal && note.reflection) {
    insights.push('Strong correlation between goal-setting and reflection quality')
  }
  if (note.completionStatus === 'completed') {
    insights.push('High completion rate suggests effective planning and execution')
  }
  if (event.location?.includes('remote') || event.location?.includes('Zoom')) {
    insights.push('Virtual events may benefit from more structured agendas')
  }
  
  return { goal, outcome, improvement, insights }
}

export function getAgentInsights(events: { event: CalendarEvent; note?: EventNote }[]): AgentInsights {
  const totalEvents = events.length
  const completedReflections = events.filter(e => e.note?.reflection).length
  const completionRate = totalEvents > 0 ? (completedReflections / totalEvents) * 100 : 0
  
  // Mock common themes
  const commonThemes = ['Productivity', 'Communication', 'Planning', 'Client Relations']
  
  // Mock improvement areas
  const improvementAreas = completionRate < 80 ? 
    ['Increase reflection completion rate', 'Set more specific goals'] : 
    ['Focus on advanced goal-setting', 'Explore pattern recognition']
  
  // Mock weekly progress
  const weeklyProgress = [
    { week: 'Week 1', completed: 3, total: 4 },
    { week: 'Week 2', completed: 5, total: 6 },
    { week: 'Week 3', completed: 4, total: 5 },
    { week: 'Week 4', completed: 6, total: 7 },
  ]
  
  return {
    totalEvents,
    completedReflections,
    completionRate,
    commonThemes,
    improvementAreas,
    weeklyProgress
  }
}

export function generateProactiveReminder(event: CalendarEvent, note?: EventNote): string | null {
  if (!note) {
    return `Don't forget to set a goal for your upcoming ${event.title} event.`
  }
  
  if (note.completionStatus === 'not-started') {
    return `Your ${event.title} event is approaching. Consider updating your goal and preparation.`
  }
  
  if (!note.reflection) {
    const hoursSinceEnd = (new Date().getTime() - event.endTime.getTime()) / (1000 * 60 * 60)
    if (hoursSinceEnd > 2) {
      return `It's been a few hours since ${event.title}. Take a moment to reflect on what happened.`
    }
  }
  
  return null
}