import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../hooks/useData'
import { Result } from '../../components/ui'
import { OverviewMetrics, Recent } from '../../components/ui/ComplaintCard'

export default function Dashboard() {
  const { user } = useAuth()
  const query = useData('/complaints?limit=5&sort=-createdAt')
  return (
    <div className="stack">
      <section className="welcome">
        <h1>
          Welcome, <span>{user.name.trim().split(/\s/)[0]}!</span>
        </h1>
        <p>Report an issue and keep track of what’s getting fixed.</p>
        <Link to="/dashboard/complaints/new" className="btn">
          <Plus />
          New complaint
        </Link>
      </section>
      <Result query={query}>
        {({ stats, complaints }) => (
          <>
            <OverviewMetrics stats={stats} />
            <Recent items={complaints} />
          </>
        )}
      </Result>
    </div>
  )
}
