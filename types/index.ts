export interface CalendarEvent {
  id: string
  title: string
  startTime: Date
  endTime: Date
  location?: string
  description?: string
}

export interface EventNote {
  eventId: string
  goal?: string
  reflection?: string
  completionStatus: 'not-started' | 'completed' | 'partially-completed'
  aiSummary?: {
    goal: string
    outcome: string
    improvement: string
    insights?: string[]
  }
}

export interface EventWithNotes extends CalendarEvent {
  note?: EventNote
}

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