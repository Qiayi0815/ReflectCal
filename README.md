# ReflectCal

A calendar reflection app with AI-powered agent features that helps you set goals before events, reflect on outcomes afterward, and gain insights from your patterns.

## Features

- **Daily Timeline**: View today's events from your calendar with goal and reflection status indicators
- **🤖 AI Agent Suggestions**: Get intelligent goal suggestions based on event type and context
- **Event Details**: Detailed view for each event with separate sections for goals, reflections, and AI summaries
- **💭 Reflection Prompts**: Agent-generated prompts to guide deeper reflection
- **🔔 Proactive Reminders**: Smart notifications for incomplete tasks and reflection opportunities
- **📊 Agent Insights**: Analytics dashboard showing patterns, completion rates, and improvement suggestions
- **Completion Status**: Track whether events are not started, completed, or partially completed
- **AI Summaries**: Automated summaries providing insights on goals, outcomes, and improvement suggestions

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

- `app/`: Next.js app router pages
- `components/`: React components
- `app/api/`: Backend API routes (calendar integration)
- `lib/`: Utility functions, mock data, and agent services
- `types/`: TypeScript type definitions

## Real Calendar Set-up (Google, iCloud)

This app includes a real calendar API route at `app/api/calendar/route.ts` and reflection sync endpoint at `app/api/calendar/reflection/route.ts`. It supports:

- Google Calendar using `GOOGLE_ACCESS_TOKEN` and optional `GOOGLE_CALENDAR_ID` (default `primary`)
- iCloud Calendar using `ICLOUD_CALENDAR_URL` (iCal URL fetch; parsing placeholder)

### Automatic reflection write-back

When you save reflection notes in event detail, the app calls `/api/calendar/reflection` and updates the Google Calendar event description and extended properties with:
- `reflectcal_goal`
- `reflectcal_reflection`
- `reflectcal_status`

This means your reflection actions can be automatically persisted back to your Google Calendar event.

Set environment variables in `.env.local`:

```env
GOOGLE_ACCESS_TOKEN=ya29.a0Ae... (OAuth2 bearer token)
GOOGLE_CALENDAR_ID=primary
# or
ICLOUD_CALENDAR_URL=https://www.icloud.com/calendar/...
```

Run with:

```bash
npm run dev
```

If neither is configured, the app uses local fallback mock data.

## Agent Features

The AI agent provides several intelligent features:

- **Goal Suggestions**: Analyzes event titles and types to suggest appropriate goals
- **Reflection Prompts**: Generates contextual prompts based on your current progress
- **Enhanced Summaries**: Creates detailed analyses with key insights
- **Proactive Reminders**: Sends timely notifications for action items
- **Pattern Recognition**: Identifies themes and trends in your events and reflections
- **Improvement Recommendations**: Suggests ways to enhance your productivity and reflection habits

## Architecture

The app maintains clean separation between:
- **UI Components**: Pure React components for presentation
- **Mock Data Layer**: Centralized data management with persistence
- **Agent Services**: AI-powered logic for suggestions, analysis, and insights
- **Type Safety**: Full TypeScript coverage for reliability

## Future Enhancements

- Real Apple Calendar integration using EventKit
- Persistent data storage with database
- User authentication and multi-device sync
- Advanced AI models for deeper insights
- Integration with productivity tools
- Customizable agent behavior