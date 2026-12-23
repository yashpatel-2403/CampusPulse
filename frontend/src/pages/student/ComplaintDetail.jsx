import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, MapPin, Pencil, Send, CalendarDays, MessagesSquare } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../hooks/useData'
import { Avatar, StatusBadge, PriorityBadge, Result, CategoryIcon } from '../../components/ui'
import { Controls, DeleteAction } from '../../components/ComplaintActions'
import { categoryLabel, formatDate, statuses } from '../../constants/complaints'
import { getErrorMessage } from '../../utils/errorHandler'
import api from '../../services/api'
function Conversation({ item }) {
  const [text, setText] = useState('')
  const { user } = useAuth()
  const client = useQueryClient()
  const path = '/complaints/' + item._id
  const messages = item.comments || []
  const post = useMutation({
    mutationFn: (text) => api.post(path + '/comments', { text }),
    onSuccess: ({ data }) => {
      const queryKey = ['complaints', user._id, path]
      client.setQueryData(
        queryKey,
        (old) => old && { ...old, complaint: { ...old.complaint, comments: data.comments } },
      )
      setText('')
      client.invalidateQueries({ queryKey })
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  })
  function send(e) {
    e.preventDefault()
    if (text.trim() && !post.isPending) post.mutate(text.trim())
  }
  return (
    <section className="panel stack">
      <h2 className="actions">
        <MessagesSquare size={21} />
        Comments ({messages.length})
      </h2>
      {messages.map((m) => (
        <article className="message" key={m._id}>
          <Avatar user={m.author} />
          <div>
            <strong>{m.author?.name || 'Former user'}</strong>{' '}
            {m.author?.role === 'admin' && <span className="pill purple">Admin</span>}
            <small className="muted">{formatDate(m.createdAt, true)}</small>
            <p>{m.text}</p>
          </div>
        </article>
      ))}
      <form onSubmit={send} className="stack">
        <textarea
          value={text}
          disabled={post.isPending}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Write a comment…"
          aria-label="Write a comment"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e)
          }}
        />
        <div className="between">
          <small className="muted">{text.length} / 500</small>
          <button className="btn" disabled={!text.trim() || post.isPending}>
            <Send />
            {post.isPending ? 'Sending…' : 'Comment'}
          </button>
        </div>
      </form>
    </section>
  )
}
export default function ComplaintDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const admin = user.role === 'admin'
  const query = useData('/complaints/' + id)
  const admins = useData('/admin/admins', 'admins', { enabled: admin })
  const { state } = useLocation()
  const listSearch = state?.listSearch || ''
  const back = { pathname: (admin ? '/admin' : '/dashboard') + '/complaints', search: listSearch }
  return (
    <div className="stack">
      <div>
        <Link to={back} className="text-btn">
          <ArrowLeft />
          {listSearch ? 'Back to results' : 'All complaints'}
        </Link>
      </div>
      <Result query={query}>
        {({ complaint: c }) => (
          <div className="split detail">
            <div className="stack">
              <article className="panel stack">
                <div className="between wrap-actions">
                  <div className="actions">
                    <CategoryIcon name={c.category} />
                    <strong>{categoryLabel(c.category)}</strong>
                  </div>
                  <div className="row-tags">
                    <StatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                  </div>
                </div>
                <h1>{c.title}</h1>
                <div className="actions wrap-actions">
                  <span className="inline-info">
                    <MapPin />
                    {c.building}
                  </span>
                  <span className="inline-info">
                    <CalendarDays />
                    {formatDate(c.createdAt, true)}
                  </span>
                </div>
                {c.coordinates?.lat != null && (
                  <p className="small muted">
                    Pinned at {c.coordinates.lat.toFixed(6)}, {c.coordinates.lng.toFixed(6)}
                  </p>
                )}
                <p className="description">{c.description}</p>
                {c.imageUrl && (
                  <a target="_blank" href={c.imageUrl} rel="noreferrer">
                    <img
                      className="attachment"
                      src={c.imageUrl}
                      alt="View complaint attachment in a new tab"
                    />
                  </a>
                )}
                {admin && c.submittedBy && (
                  <div className="identity">
                    <Avatar user={c.submittedBy} />
                    <span>
                      <strong>
                        {c.submittedBy.name} · {c.submittedBy.department}
                      </strong>
                      <small>{c.submittedBy.email}</small>
                    </span>
                  </div>
                )}
                {(admin || c.status === 'Pending') && (
                  <div className="actions wrap-actions">
                    {!admin && (
                      <Link className="btn secondary" to="edit" state={{ listSearch }}>
                        <Pencil />
                        Edit
                      </Link>
                    )}
                    <DeleteAction
                      item={c}
                      admin={admin}
                      afterDelete={() => navigate(back, { replace: true })}
                    />
                  </div>
                )}
              </article>
              <Conversation item={c} />
            </div>
            <aside className="stack">
              {admin && (
                <section className="panel stack">
                  <h2>Manage complaint</h2>
                  <Controls item={c} admins={admins.data?.admins} />
                  {admins.isError && (
                    <button className="text-btn" onClick={() => admins.refetch()}>
                      Retry loading admins
                    </button>
                  )}
                </section>
              )}
              <section className="panel stack">
                <h2>Progress</h2>
                <ol className="timeline">
                  {statuses.map((s, i) => (
                    <li
                      key={s}
                      className={statuses.indexOf(c.status) >= i ? 'done' : ''}
                      aria-current={c.status === s ? 'step' : undefined}
                    >
                      <span>{statuses.indexOf(c.status) >= i ? <Check size={15} /> : i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
                {c.assignedAdmin?.name && <p>Assigned to {c.assignedAdmin.name}</p>}
                <p className="muted small">Last updated {formatDate(c.updatedAt || c.createdAt, true)}</p>
              </section>
            </aside>
          </div>
        )}
      </Result>
    </div>
  )
}
