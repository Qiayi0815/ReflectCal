import { DailyTimeline } from '../components/DailyTimeline'
import Link from 'next/link'

export default function Home() {
  return (
    <main className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">ReflectCal</h1>
        <Link
          href="/insights"
          className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
        >
          🤖 Agent Insights
        </Link>
      </div>
      <DailyTimeline />
    </main>
  )
}