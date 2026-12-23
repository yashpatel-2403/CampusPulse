import { Bell, CheckCheck, MessageCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useData } from '../../hooks/useData'
import api from '../../services/api'
import { formatDate } from '../../constants/complaints'
import { Result } from './index'
import toast from 'react-hot-toast'

export default function NotificationBell({ base }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef(),
    button = useRef()
  const client = useQueryClient()
  const query = useData('/users/notifications', 'notifications')
  const unread = query.data?.unread || 0
  const mark = useMutation({
    mutationFn: () => api.put('/users/notifications/read'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
    onError: () => toast.error('Couldn’t mark notifications as read'),
  })
  useEffect(() => {
    if (!open) return
    const outside = (e) => {
      if (!wrap.current?.contains(e.target)) setOpen(false)
    }
    const escape = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <div className="notifications" ref={wrap}>
      <button
        ref={button}
        className="icon-btn"
        aria-expanded={open}
        aria-label={'Notifications, ' + unread + ' unread'}
        onClick={() => {
          setOpen(!open)
          if (!open && unread && !mark.isPending) mark.mutate()
        }}
      >
        <Bell />
        {unread > 0 && <span>{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <section className="notice-list panel">
          <div className="between">
            <h3>Notifications</h3>
            {unread > 0 && (
              <button className="text-btn" disabled={mark.isPending} onClick={() => mark.mutate()}>
                <CheckCheck />
                Read all
              </button>
            )}
          </div>
          <Result query={query}>
            {({ notifications }) =>
              notifications.length ? (
                notifications.map((n) => {
                  const id = n.complaintId?._id || n.complaintId
                  const content = (
                    <>
                      <MessageCircle size={17} />
                      <span>
                        {n.message}
                        <small>{formatDate(n.createdAt, true)}</small>
                      </span>
                    </>
                  )
                  return id ? (
                    <Link
                      key={n._id}
                      className="notice"
                      onClick={() => setOpen(false)}
                      to={base + '/complaints/' + id}
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className="notice" key={n._id}>
                      {content}
                    </div>
                  )
                })
              ) : (
                <p className="state">No notifications yet</p>
              )
            }
          </Result>
        </section>
      )}
    </div>
  )
}
