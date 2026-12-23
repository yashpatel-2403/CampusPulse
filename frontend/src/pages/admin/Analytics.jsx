import { Link } from 'react-router-dom'
import { Files, CircleCheck, Clock3, TriangleAlert, MapPinned } from 'lucide-react'
import { useData } from '../../hooks/useData'
import { Recent } from '../../components/ui/ComplaintCard'
import { Metric, PageHeader, Result } from '../../components/ui'
import { Monthly, Resolution, Distribution } from '../../components/Charts'
export default function Analytics() {
  const query = useData('/admin/stats')
  return (
    <div className="stack">
      <PageHeader
        title="Analytics"
        subtitle="Explore trends by category, priority and building."
        action={
          <Link className="btn secondary" to="/admin/heatmap">
            <MapPinned />
            Campus heatmap
          </Link>
        }
      />
      <Result query={query}>
        {({ stats, monthly, byCategory, byPriority, byBuilding, recentlyResolved }) => (
          <>
            <div className="metrics">
              <Metric label="Total complaints" value={stats.total} icon={Files} tone="purple" />
              <Metric label="Resolved" value={stats.resolved} icon={CircleCheck} />
              <Metric label="Active" value={stats.pending + stats.inProgress} icon={Clock3} tone="gold" />
              <Metric label="Open emergencies" value={stats.emergency} icon={TriangleAlert} tone="red" />
            </div>
            <div className="twocol">
              <Monthly items={monthly} />
              <Resolution stats={stats} />
            </div>
            <div className="twocol">
              <Distribution items={byCategory} title="Complaints by category" field="category" />
              <div className="stack">
                <Distribution items={byPriority} title="Priority breakdown" field="priority" />
                <Distribution items={byBuilding} title="Top locations" field="building" limit={5} />
              </div>
            </div>
            {!!recentlyResolved.length && (
              <Recent items={recentlyResolved} admin title="Recently resolved" all={false} />
            )}
          </>
        )}
      </Result>
    </div>
  )
}
