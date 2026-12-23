import { Link } from 'react-router-dom'
import { ArrowRight, MapPinned } from 'lucide-react'
import { useData } from '../../hooks/useData'
import { OverviewMetrics, Recent } from '../../components/ui/ComplaintCard'
import { PageHeader, Result } from '../../components/ui'
import { Monthly, Resolution, Distribution } from '../../components/Charts'
export default function Dashboard() {
  const query = useData('/admin/stats')
  return (
    <div className="stack">
      <PageHeader
        title="Campus overview"
        subtitle="Monitor reports and see what needs attention."
        action={
          <div className="actions">
            <Link className="btn secondary" to="/admin/heatmap">
              <MapPinned /> Heatmap
            </Link>
            <Link className="btn" to="/admin/complaints">
              Manage complaints
              <ArrowRight />
            </Link>
          </div>
        }
      />
      <Result query={query}>
        {(data) => (
          <>
            <OverviewMetrics stats={data.stats} admin />
            {!!data.emergencyComplaints.length && (
              <Recent admin title="Open emergencies" items={data.emergencyComplaints} />
            )}
            <div className="twocol">
              <Monthly items={data.monthly} />
              <Resolution stats={data.stats} />
            </div>
            <Recent admin items={data.recentComplaints} />
            <div className="twocol">
              <Distribution items={data.byCategory} title="Categories" field="category" limit={5} />
              <Distribution
                items={data.byBuilding}
                title="Most reported locations"
                field="building"
                limit={5}
              />
            </div>
          </>
        )}
      </Result>
    </div>
  )
}
