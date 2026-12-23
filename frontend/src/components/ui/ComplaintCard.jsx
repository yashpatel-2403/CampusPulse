import { Link } from 'react-router-dom'
import { ChevronRight, ArrowRight, Files, Clock3, Timer, CircleCheck, TriangleAlert } from 'lucide-react'
import { CategoryIcon, StatusBadge, PriorityBadge, Metric, Empty } from './index'
import { categoryLabel, formatDate } from '../../constants/complaints'

export function OverviewMetrics({ stats, admin }) {
  const base = admin ? '/admin/complaints' : '/dashboard/complaints'
  return (
    <div className={'metrics' + (admin ? ' admin' : '')}>
      <Metric to={base} icon={Files} label="Total complaints" value={stats.total} tone="purple" />
      <Metric to={base + '?status=Pending'} icon={Clock3} label="Pending" value={stats.pending} tone="gold" />
      <Metric
        to={base + '?status=In%20Progress'}
        icon={Timer}
        label="In progress"
        value={stats.inProgress}
        tone="blue"
      />
      <Metric
        to={base + '?status=Resolved'}
        icon={CircleCheck}
        label="Resolved"
        value={stats.resolved}
        percent={!admin && stats.total ? Math.round((stats.resolved / stats.total) * 100) : null}
      />
      {admin && <Metric icon={TriangleAlert} label="Open emergencies" value={stats.emergency} tone="red" />}
    </div>
  )
}
export function Subject({ item, admin }) {
  return (
    <span className="subject">
      {item.imageUrl ? (
        <img src={item.imageUrl} loading="lazy" alt="" />
      ) : (
        <CategoryIcon name={item.category} />
      )}
      <span>
        <strong className="truncate-one">{item.title}</strong>
        <small className="truncate-one">
          {[categoryLabel(item.category), item.building, admin && item.submittedBy?.name]
            .filter(Boolean)
            .join(' · ')}
        </small>
      </span>
    </span>
  )
}
export default function ComplaintCard({ item, admin, listSearch }) {
  return (
    <Link
      to={(admin ? '/admin' : '/dashboard') + '/complaints/' + item._id}
      state={{ listSearch }}
      className="complaint-row"
    >
      <Subject item={item} admin={admin} />
      <div className="row-tags">
        <StatusBadge status={item.status} />
        <PriorityBadge priority={item.priority} />
      </div>
      <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
      <ChevronRight className="row-arrow" size={17} />
    </Link>
  )
}
export function Recent({ items, admin, title = 'Recent complaints', all = true }) {
  return (
    <section className="panel">
      <div className="between section-title">
        <h2>{title}</h2>
        {all && (
          <Link to={(admin ? '/admin' : '/dashboard') + '/complaints'} className="text-btn">
            View all <ArrowRight />
          </Link>
        )}
      </div>
      {items.length ? (
        items.map((item) => <ComplaintCard key={item._id} item={item} admin={admin} />)
      ) : (
        <Empty title="No complaints yet">
          {admin
            ? 'New reports will appear here.'
            : 'When you report an issue, you can follow its progress here.'}
        </Empty>
      )}
    </section>
  )
}
