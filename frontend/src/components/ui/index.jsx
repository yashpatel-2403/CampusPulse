import { useId, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Inbox,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  LoaderCircle,
  Check,
  Clock3,
  Timer,
  Flag,
} from 'lucide-react'
import { categories, statusTone, priorityTone } from '../../constants/complaints'

export function Load({ text = 'Loading…' }) {
  return (
    <div className="state" role="status">
      <LoaderCircle className="spin" size={30} />
      {text}
    </div>
  )
}
export function Failure({ retry, message = 'Couldn’t load this information. Please try again.' }) {
  return (
    <div role="alert" className="state">
      <AlertCircle />
      <p>{message}</p>
      <button type="button" className="btn secondary" onClick={() => retry()}>
        <RefreshCw />
        Try again
      </button>
    </div>
  )
}
export function Empty({ title, children, action }) {
  return (
    <div className="state">
      <span className="icon-tile purple">
        <Inbox />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}
export function Result({ query, children }) {
  if (query.isPending) return <Load />
  const status = query.error?.response?.status
  if (query.isError && (!query.data || (status && status < 500)))
    return <Failure retry={query.refetch} message={query.error.response?.data?.message} />
  return (
    <>
      {query.isError && (
        <div className="between wrap-actions small muted" role="alert">
          Showing the last available data.{' '}
          <button type="button" className="text-btn" onClick={() => query.refetch()}>
            Retry update
          </button>
        </div>
      )}
      {children(query.data)}
    </>
  )
}
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="page-heading between">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
export function Avatar({ user }) {
  const initials = user?.name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  return (
    <span className="avatar">
      {initials}
      {user?.profilePhoto && (
        <img
          key={user.profilePhoto}
          src={user.profilePhoto}
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.hidden = true
          }}
        />
      )}
    </span>
  )
}
export function CategoryIcon({ name }) {
  const [Icon, tone] = categories[name] || categories.Other
  return (
    <span className={'icon-tile ' + tone}>
      <Icon />
    </span>
  )
}
export function StatusBadge({ status }) {
  const Icon = status === 'Resolved' ? Check : status === 'Pending' ? Clock3 : Timer
  return (
    <span className={'pill ' + statusTone[status]}>
      <Icon />
      {status}
    </span>
  )
}
export function PriorityBadge({ priority }) {
  return (
    <span className={'pill ' + priorityTone[priority]}>
      <Flag />
      {priority}
    </span>
  )
}
export function Metric({ label, value, icon: Icon, tone = 'green', to, percent }) {
  const Tag = to ? Link : 'div'
  return (
    <Tag to={to} className="metric panel">
      <div className="between">
        <span>{label}</span>
        <span className={'icon-tile ' + tone}>
          <Icon />
        </span>
      </div>
      <strong>{value}</strong>
      {percent != null && (
        <small className="metric-progress">
          <span style={{ '--progress': percent + '%' }} />
          {percent}%
        </small>
      )}
    </Tag>
  )
}
export function Pagination({ page, total, limit, onChange }) {
  const pages = Math.ceil(total / limit)
  if (pages <= 1) return null
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  return (
    <nav className="pagination between" aria-label="Pages">
      <span>
        {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
      </span>
      <div className="actions">
        <button
          className="icon-btn"
          disabled={page <= 1}
          aria-label="Previous page"
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft />
        </button>
        {Array.from({ length: Math.min(5, pages) }, (_, i) => start + i).map((p) => (
          <button
            className="icon-btn page-number"
            key={p}
            aria-current={page === p ? 'page' : undefined}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        ))}
        <span className="page-mobile">
          {page} / {pages}
        </span>
        <button
          className="icon-btn"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </nav>
  )
}
export function Dialog({ title, onClose, children, busy = false, className = '' }) {
  const ref = useRef(null),
    id = useId()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return createPortal(
    <dialog
      className={'dialog ' + className}
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(e) => {
        if (!busy && e.target === e.currentTarget) onClose()
      }}
    >
      <div>
        <div className="between">
          <h2 id={id}>{title}</h2>
          <button aria-label="Close" className="icon-btn" disabled={busy} onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}
export function DeleteDialog({ title, onClose, onConfirm, busy }) {
  return (
    <Dialog title="Delete complaint?" onClose={onClose} busy={busy}>
      <p>“{title}” and all its comments will be permanently removed.</p>
      <div className="actions end">
        <button className="btn secondary" disabled={busy} onClick={onClose}>
          Cancel
        </button>
        <button className="btn danger" disabled={busy} onClick={onConfirm}>
          {busy ? 'Deleting…' : 'Delete complaint'}
        </button>
      </div>
    </Dialog>
  )
}
