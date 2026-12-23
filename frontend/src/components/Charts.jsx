import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { categoryLabel, priorityColors } from '../constants/complaints'
import { Empty } from './ui'
const statusColors = { Pending: '#dfa328', 'In Progress': '#5788db', Resolved: '#0b8b67' }
const accents = ['#684aec', '#f39556', '#5186ef', '#e7ab2b', '#c178d9', '#32af9b']
export function Distribution({ items, title, field, limit = items.length }) {
  const max = Math.max(1, ...items.map((row) => row.count))
  const [all, setAll] = useState(false)
  return (
    <section className="panel stack">
      <div className="between">
        <h2>{title}</h2>
        {items.length > limit && (
          <button className="text-btn" onClick={() => setAll(!all)}>
            {all ? 'Show less' : 'Show all'}
          </button>
        )}
      </div>
      {items.length ? (
        <div className="bars">
          {items.slice(0, all ? items.length : limit).map(({ _id, count }, i) => {
            const color = field === 'priority' ? priorityColors[_id] : accents[i % accents.length]
            return (
              <Link key={_id} to={'/admin/complaints?' + new URLSearchParams({ [field]: _id })}>
                <div className="between">
                  <span>{categoryLabel(_id)}</span>
                  <strong>{count}</strong>
                </div>
                <div className="track">
                  <div style={{ width: (count / max) * 100 + '%', backgroundColor: color }} />
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <Empty title="No reports to display" />
      )}
    </section>
  )
}
export function Monthly({ items }) {
  const now = new Date()
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1))
    const item = items.find(
      ({ _id }) => _id.year === date.getUTCFullYear() && _id.month === date.getUTCMonth() + 1,
    )
    return {
      month: date.toLocaleString('en-IN', { timeZone: 'UTC', month: 'short' }),
      count: item?.count || 0,
    }
  })
  const peak = Math.max(1, ...months.map((m) => m.count))
  return (
    <section className="panel stack">
      <div className="between wrap-actions">
        <h2>Complaint volume</h2>
        <span className="muted small">Last 6 months</span>
      </div>
      <div className="monthly">
        {months.map(({ month, count }) => (
          <div className="month" key={month}>
            <div style={{ height: Math.max(1, (100 * count) / peak) + '%' }}>
              <strong>{count}</strong>
            </div>
            <span>{month}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
export function Resolution({ stats }) {
  const { resolved, inProgress, pending, total } = stats
  const rows = [
    ['Resolved', resolved],
    ['In Progress', inProgress],
    ['Pending', pending],
  ]
  const percent = (n) => (total ? (n / total) * 100 : 0)
  const stop1 = percent(resolved) + '%',
    stop2 = percent(resolved + inProgress) + '%'
  const background = total
    ? 'conic-gradient(' +
      statusColors.Resolved +
      ' 0 ' +
      stop1 +
      ', ' +
      statusColors['In Progress'] +
      ' ' +
      stop1 +
      ' ' +
      stop2 +
      ', ' +
      statusColors.Pending +
      ' ' +
      stop2 +
      ' 100%)'
    : '#efedf6'
  return (
    <section className="panel stack">
      <h2>Resolution rate</h2>
      <div className="resolution">
        <div className="donut" style={{ background }}>
          <div>
            <strong>{Math.round(percent(resolved))}%</strong>
            <span>Resolved</span>
          </div>
        </div>
        <div className="legend">
          {rows.map(([status, count]) => (
            <Link key={status} to={'/admin/complaints?status=' + encodeURIComponent(status)}>
              <span style={{ background: statusColors[status] }} />
              {status}
              <strong>{count}</strong>
              <ArrowUpRight size={14} />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
