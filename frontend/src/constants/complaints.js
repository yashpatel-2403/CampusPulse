import {
  Zap,
  Wifi,
  Droplets,
  Building2,
  Armchair,
  Sparkles,
  ShieldCheck,
  Presentation,
  FlaskConical,
  Ellipsis,
} from 'lucide-react'
export const categories = {
  Electrical: [Zap, 'gold'],
  WiFi: [Wifi, 'purple'],
  Plumbing: [Droplets, 'blue'],
  Hostel: [Building2, 'coral'],
  Cleanliness: [Sparkles, 'green'],
  Furniture: [Armchair, 'pink'],
  Security: [ShieldCheck, 'blue'],
  Classroom: [Presentation, 'purple'],
  Laboratory: [FlaskConical, 'aqua'],
  Other: [Ellipsis, 'gray'],
}
export const categoryNames = Object.keys(categories)
export const categoryLabel = (name) => (name === 'WiFi' ? 'Wi-Fi' : name)
export const statuses = ['Pending', 'In Progress', 'Resolved']
export const priorities = ['Low', 'Medium', 'High', 'Emergency']
export const priorityColors = { Emergency: '#ce4545', High: '#da721b', Medium: '#b58b13', Low: '#19856c' }
export const departments = [
  'Computer Science',
  'Mechanical',
  'Electrical',
  'Civil',
  'IT',
  'Electronics',
  'Chemical',
  'Other',
]
export const statusTone = { Pending: 'gold', 'In Progress': 'blue', Resolved: 'green' }
export const priorityTone = { Emergency: 'red', High: 'coral', Medium: 'gold', Low: 'green' }
export const formatDate = (value, withTime = false) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
      })
    : '—'
