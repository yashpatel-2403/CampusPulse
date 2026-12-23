import { Suspense, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, LogOut, ArrowUpRight, University } from 'lucide-react'
import { Brand } from '../components/Brand'
import { useAuth } from '../context/AuthContext'
import { SocketProvider } from '../context/SocketContext'
import { Avatar, Dialog, Load } from '../components/ui'
import ErrorBoundary from '../components/ErrorBoundary'
import NotificationBell from '../components/ui/NotificationBell'
import ConnectionStatus from '../components/ConnectionStatus'
import { adminNav } from './AdminLayout'
import { studentNav } from './StudentLayout'
import './workspace.css'
import './content.css'
export default function Workspace({ children }) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  const admin = user.role === 'admin'
  const base = admin ? '/admin' : '/dashboard'
  const label = admin ? 'Admin workspace' : 'Student workspace'
  const navigation = (
    <>
      <span className="eyebrow">{label}</span>
      <nav>
        {(admin ? adminNav : studentNav).map(([path, text, Icon]) => (
          <NavLink
            key={path}
            to={base + path}
            end={path !== '/complaints' || pathname.endsWith('/new')}
            onClick={() => setMenu(false)}
          >
            <Icon />
            {text}
          </NavLink>
        ))}
      </nav>
      <div className="rail-bottom">
        <div className="identity">
          <Avatar user={user} />
          <span>
            <strong>{user.name}</strong>
            <small>{user.department || user.role}</small>
          </span>
        </div>
        <button className="leave" onClick={logout}>
          <LogOut />
          Sign out
        </button>
      </div>
    </>
  )
  return (
    <SocketProvider>
      <div className="workspace">
        <aside className="sidebar">
          <Brand />
          {navigation}
        </aside>
        {menu && (
          <Dialog className="drawer" title="Campus Pulse" onClose={() => setMenu(false)}>
            {navigation}
          </Dialog>
        )}
        <div className="work-main">
          <header className="work-header">
            <div className="actions narrow">
              <button className="icon-btn" aria-label="Open navigation" onClick={() => setMenu(true)}>
                <Menu />
              </button>
              <Brand />
            </div>
            <span className="school">
              <University size={18} />
              LD College of Engineering
            </span>
            <div className="actions">
              <ConnectionStatus />
              <NotificationBell base={base} />
              {admin ? (
                <Avatar user={user} />
              ) : (
                <Link to="/dashboard/profile" aria-label="My profile">
                  <Avatar user={user} />
                </Link>
              )}
            </div>
          </header>
          <main key={pathname}>
            <ErrorBoundary>
              <Suspense fallback={<Load />}>{children}</Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </SocketProvider>
  )
}
