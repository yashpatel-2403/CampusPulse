import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import ErrorBoundary from './components/ErrorBoundary'
import LandingPage from './pages/LandingPage'
import { Load, Failure } from './components/ui'

const Account = lazy(() => import('./pages/LoginPage'))
const Shell = lazy(() => import('./layouts/Workspace'))
const Dashboard = lazy(() => import('./pages/student/Dashboard'))
const Complaints = lazy(() => import('./pages/student/MyComplaints'))
const NewComplaint = lazy(() => import('./pages/student/NewComplaint'))
const Detail = lazy(() => import('./pages/student/ComplaintDetail'))
const Edit = lazy(() => import('./pages/student/EditComplaint'))
const Profile = lazy(() => import('./pages/student/Profile'))
const Admin = lazy(() => import('./pages/admin/Dashboard'))
const Manage = lazy(() => import('./pages/admin/ManageComplaints'))
const Analytics = lazy(() => import('./pages/admin/Analytics'))
const Heatmap = lazy(() => import('./pages/admin/Heatmap'))
const Users = lazy(() => import('./pages/admin/Users'))
const Boundary = lazy(() => import('./pages/admin/BoundaryEditor'))

const client = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (attempt, error) => attempt < 1 && (!error.response || error.response.status >= 500),
      staleTime: 15000,
    },
  },
})
function Guard({ role }) {
  const { user, loading, error, restore, logout } = useAuth()
  const { pathname, search } = useLocation()
  if (loading) return <Load />
  if (error)
    return (
      <div className="center-page">
        <Failure
          retry={restore}
          message="We couldn’t restore your session. Check your connection and try again."
        />
        <button className="text-btn" onClick={logout}>
          Sign out
        </button>
      </div>
    )
  if (!user) return <Navigate replace to="/login" state={{ from: pathname + search }} />
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />
  return (
    <Shell>
      <Outlet />
    </Shell>
  )
}
function Router() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' })
    else document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [pathname, hash])
  return (
    <Suspense fallback={<Load />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Account />} />
        <Route path="/signup" element={<Account signupMode />} />
        <Route path="/dashboard" element={<Guard role="student" />}>
          <Route index element={<Dashboard />} />
          <Route path="complaints" element={<Complaints />} />
          <Route path="complaints/new" element={<NewComplaint />} />
          <Route path="complaints/:id" element={<Detail />} />
          <Route path="complaints/:id/edit" element={<Edit />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="/admin" element={<Guard role="admin" />}>
          <Route index element={<Admin />} />
          <Route path="complaints" element={<Manage />} />
          <Route path="complaints/:id" element={<Detail />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="heatmap" element={<Heatmap />} />
          <Route path="users" element={<Users />} />
          <Route path="boundary" element={<Boundary />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <AuthProvider>
            <Toaster
              position="top-center"
              toastOptions={{
                duration: 3800,
                style: {
                  borderRadius: 14,
                  fontSize: 14,
                  color: 'var(--ink)',
                  boxShadow: '0 6px 32px #30206122',
                },
              }}
            />
            <Router />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
