import { AgentInsightsView } from '../../components/AgentInsightsView'

export default function InsightsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Agent Insights</h1>
      <AgentInsightsView />
    </div>
  )
}