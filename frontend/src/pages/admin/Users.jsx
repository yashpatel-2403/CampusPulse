import { useState } from 'react'
import { Search } from 'lucide-react'
import { Avatar, PageHeader, Empty, Pagination, Result } from '../../components/ui'
import { useData } from '../../hooks/useData'
import { formatDate } from '../../constants/complaints'
function Directory({ users }) {
  const [search, setSearch] = useState(''),
    [dept, setDept] = useState(''),
    [requested, setPage] = useState(1)
  const matched = users.filter(
    (u) =>
      (!dept || u.department === dept) &&
      [u.name, u.email, u.department].some((field) =>
        field?.toLowerCase().includes(search.trim().toLowerCase()),
      ),
  )
  const limit = 12,
    page = Math.min(requested, Math.ceil(matched.length / limit) || 1)
  return (
    <section className="panel stack">
      <div className="filters">
        <label className="search-box">
          <Search />
          <input
            type="search"
            placeholder="Search name, email or department"
            aria-label="Search students"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <select
          aria-label="Filter department"
          value={dept}
          onChange={(e) => {
            setDept(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All departments</option>
          {[...new Set(users.map((u) => u.department).filter(Boolean))].sort().map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </div>
      <div>
        <div className="section-title between">
          <h2>Student directory</h2>
          <span className="pill purple">
            {matched.length} of {users.length}
          </span>
        </div>
        {matched.slice((page - 1) * limit, page * limit).map((u) => (
          <article className="student-row" key={u._id}>
            <Avatar user={u} />
            <div>
              <strong className="truncate-one">{u.name}</strong>
              <small className="truncate-one">{u.email}</small>
            </div>
            <span className="pill blue">{u.department || 'No department'}</span>
            <small>Joined {formatDate(u.createdAt)}</small>
          </article>
        ))}
        {!matched.length && <Empty title="No students found" />}
        <Pagination page={page} total={matched.length} limit={limit} onChange={setPage} />
      </div>
    </section>
  )
}
export default function Users() {
  const query = useData('/admin/users', 'users')
  return (
    <div className="stack">
      <PageHeader title="Students" subtitle="Find registered students across departments." />
      <Result query={query}>{({ users }) => <Directory users={users} />}</Result>
    </div>
  )
}
