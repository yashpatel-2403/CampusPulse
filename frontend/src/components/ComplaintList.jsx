import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Plus, Search, ArrowUpRight, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { PageHeader, Empty, Pagination, Result } from './ui'
import ComplaintCard, { Subject } from './ui/ComplaintCard'
import { Controls, DeleteAction } from './ComplaintActions'
import { categoryNames, categoryLabel, statuses, priorities, formatDate } from '../constants/complaints'
import { BUILDING_NAMES } from '../constants/campus'
import { useData } from '../hooks/useData'

function AdminRow({ item, listSearch }) {
  const url = '/admin/complaints/' + item._id
  return (
    <article className="complaint-row admin-row">
      <Link className="admin-subject" to={url} state={{ listSearch }}>
        <Subject item={item} admin />
      </Link>
      <Controls item={item} />
      <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
      <div className="actions">
        <Link className="icon-btn" aria-label={'View ' + item.title} to={url} state={{ listSearch }}>
          <ArrowUpRight />
        </Link>
        <DeleteAction admin item={item} compact />
      </div>
    </article>
  )
}

export default function ComplaintList({ admin = false }) {
  const [params, setParams] = useSearchParams()
  const { search: listSearch } = useLocation()
  const [showFilters, setShowFilters] = useState(false)
  const limit = admin ? 15 : 10
  const page = Math.max(1, parseInt(params.get('page'), 10) || 1)
  const search = params.get('search') || ''
  const [input, setInput] = useState(search)
  useEffect(() => setInput(search), [search])
  useEffect(() => {
    if (input === search) return
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params)
      if (input) next.set('search', input)
      else next.delete('search')
      next.delete('page')
      setParams(next, { replace: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [input, search, params, setParams])
  const request = new URLSearchParams({ page, limit })
  const filterKeys = ['status', 'category', 'priority', ...(admin ? ['building'] : [])]
  const activeFilters = filterKeys.filter((key) => params.get(key))
  for (const key of [...filterKeys, 'search', 'sort']) {
    if (params.get(key)) request.set(key, params.get(key))
  }
  const query = useData((admin ? '/admin' : '') + '/complaints?' + request)
  const lastPage = query.data?.pages
  useEffect(() => {
    if (lastPage == null || page <= Math.max(1, lastPage)) return
    const next = new URLSearchParams(params)
    next.set('page', String(Math.max(1, lastPage)))
    setParams(next, { replace: true })
  }, [lastPage, page, params, setParams])
  function change(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: key !== 'page' })
  }
  function select(label, key, options) {
    return (
      <select aria-label={label} value={params.get(key) || ''} onChange={(e) => change(key, e.target.value)}>
        <option value="">{label}</option>
        {params.get(key) && !options.includes(params.get(key)) && (
          <option value={params.get(key)}>{params.get(key)}</option>
        )}
        {options.map((x) => (
          <option key={x} value={x}>
            {categoryLabel(x)}
          </option>
        ))}
      </select>
    )
  }
  const reset = () => {
    setInput('')
    setParams({}, { replace: true })
  }
  const filtered = !!(input || [...params.keys()].some((k) => k !== 'page'))
  return (
    <div className="stack">
      <PageHeader
        title={admin ? 'Complaints' : 'My complaints'}
        subtitle={
          admin
            ? 'Review, prioritize and respond to campus reports.'
            : 'Track your reports and follow up with the campus team.'
        }
        action={
          !admin && (
            <Link className="btn" to="new" state={{ listSearch }}>
              <Plus />
              New complaint
            </Link>
          )
        }
      />
      <section className="panel stack">
        <div className="filters">
          <label className="search-box">
            <Search />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={100}
              placeholder="Search complaints"
              aria-label="Search complaints"
            />
          </label>
          <button
            className="btn secondary filter-toggle"
            aria-expanded={showFilters}
            aria-controls="list-filters"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal /> Filters
          </button>
          <div id="list-filters" className={'filter-options' + (showFilters ? ' expanded' : '')}>
            {select('All statuses', 'status', statuses)}
            {select('All categories', 'category', categoryNames)}
            {select('All priorities', 'priority', priorities)}
            {admin && select('All buildings', 'building', BUILDING_NAMES)}
          </div>
        </div>
        {activeFilters.length > 0 && (
          <div className="active-filters">
            {activeFilters.map((key) => (
              <button
                key={key}
                aria-label={'Remove ' + key + ' filter'}
                aria-description={categoryLabel(params.get(key))}
                onClick={() => change(key, '')}
              >
                {categoryLabel(params.get(key))} <X size={14} />
              </button>
            ))}
          </div>
        )}
        <div className="between wrap-actions">
          <span className="muted small" aria-live="polite">
            {query.data && query.data.total + ' ' + (query.data.total === 1 ? 'complaint' : 'complaints')}
          </span>
          <div className="actions">
            {filtered && (
              <button className="text-btn" onClick={reset}>
                <RotateCcw />
                Reset
              </button>
            )}
            <select
              className="sort-select"
              aria-label="Sort by"
              value={params.get('sort') || '-createdAt'}
              onChange={(e) => change('sort', e.target.value)}
            >
              <option value="-createdAt">Newest first</option>
              <option value="createdAt">Oldest first</option>
              <option value="-updatedAt">Last updated</option>
            </select>
          </div>
        </div>
        <Result query={query}>
          {({ complaints, total }) =>
            complaints.length ? (
              <div>
                {complaints.map((item) =>
                  admin ? (
                    <AdminRow key={item._id} item={item} listSearch={listSearch} />
                  ) : (
                    <ComplaintCard key={item._id} item={item} listSearch={listSearch} />
                  ),
                )}
                <Pagination
                  page={page}
                  total={total}
                  limit={limit}
                  onChange={(v) => {
                    change('page', v)
                    window.scrollTo(0, 0)
                  }}
                />
              </div>
            ) : (
              <Empty
                title={filtered ? 'No matching complaints' : 'No complaints yet'}
                action={
                  filtered && (
                    <button className="btn secondary" onClick={reset}>
                      Clear filters
                    </button>
                  )
                }
              >
                {filtered ? 'Try a different search or filter.' : 'New complaints will appear here.'}
              </Empty>
            )
          }
        </Result>
      </section>
    </div>
  )
}
