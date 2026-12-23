import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  Flame,
  Layers,
  MapPin,
  MapPinOff,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react'
import { ScaleControl } from 'react-leaflet'
import { useData } from '../../hooks/useData'
import { useBoundary } from '../../services/boundary'
import CampusMap from '../../components/ui/CampusMap'
import { Dialog, PageHeader, Result, StatusBadge } from '../../components/ui'
import { priorities, statuses, priorityTone } from '../../constants/complaints'
import ReportPins, { ReportLink } from './ReportPins'
import './heatmap.css'

const modes = [
  ['Both', Layers],
  ['Heat', Flame],
  ['Pins', MapPin],
]
function byBuilding(items) {
  const groups = new Map()
  for (const item of items) {
    if (!groups.has(item.building)) groups.set(item.building, [])
    groups.get(item.building).push(item)
  }
  return Array.from(groups, ([name, reports]) => ({ name, reports })).sort(
    (a, b) => b.reports.length - a.reports.length || a.name.localeCompare(b.name),
  )
}
function count(items, key, value) {
  return items.filter((item) => item[key] === value).length
}

function LocationPanel({ locations, selected, select, onHighlight }) {
  const [search, setSearch] = useState('')
  const matches = locations.filter(({ name }) => name.toLowerCase().includes(search.trim().toLowerCase()))
  if (selected)
    return (
      <aside className="location-panel">
        <button className="text-btn" onClick={() => select(null)}>
          <ArrowLeft />
          All locations
        </button>
        <h2>{selected.name}</h2>
        <div className="location-list">
          {selected.reports.map((p) => (
            <ReportLink key={p._id} item={p} />
          ))}
        </div>
      </aside>
    )
  return (
    <aside className="location-panel">
      <div className="between">
        <h2>Locations</h2>
        <span className="pill purple">{locations.length}</span>
      </div>
      <label className="location-search">
        <Search size={16} />
        <input
          aria-label="Find a building"
          type="search"
          placeholder="Find a building"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="location-list">
        {matches.map(({ name, reports }) => (
          <button
            key={name}
            className="location-row"
            onClick={() => {
              setSearch('')
              select(name)
            }}
            onMouseEnter={() => onHighlight(name)}
            onMouseLeave={() => onHighlight(null)}
            onFocus={() => onHighlight(name)}
            onBlur={() => onHighlight(null)}
          >
            <span className="location-name">{name}</span>
            <strong>{reports.length}</strong>
            <ChevronRight size={16} />
            <span className="location-bar" aria-hidden="true">
              {priorities.map((p) => (
                <i
                  key={p}
                  className={'map-' + priorityTone[p]}
                  style={{ width: (count(reports, 'priority', p) / locations[0].reports.length) * 100 + '%' }}
                />
              ))}
            </span>
          </button>
        ))}
        {!matches.length && (
          <div className="location-empty">
            <MapPinOff />
            {search ? 'No buildings found' : 'No matching locations'}
            {search && (
              <button className="text-btn" onClick={() => setSearch('')}>
                Clear search
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}

function CampusHeatmap({ items, boundary, refresh, refreshing }) {
  const [priority, setPriority] = useState('')
  const [status, setStatus] = useState('')
  const [mode, setMode] = useState('Both')
  const [building, setBuilding] = useState(null)
  const [highlight, setHighlight] = useState(null)
  const [expanded, setExpanded] = useState(false)
  const mapRef = useRef(null)
  const filtered = useMemo(
    () => items.filter((c) => (!priority || priority === c.priority) && (!status || status === c.status)),
    [items, priority, status],
  )
  const locations = useMemo(() => byBuilding(filtered), [filtered])
  const selected = locations.find((l) => l.name === building)
  const visible = selected?.reports || filtered
  // A filter can hide all pins in a manually zoomed view. Refit to campus when the results change.
  const focus = useMemo(() => (selected ? selected.reports.map((p) => p.coordinates) : null), [selected])
  const hasFilters = priority || status || selected
  function select(name) {
    setHighlight(null)
    setBuilding(name)
    if (mapRef.current?.getBoundingClientRect().bottom < 100)
      mapRef.current.scrollIntoView({ block: 'center' })
  }
  function filter(key, value) {
    select(null)
    if (key === 'priority') setPriority(value)
    else setStatus(value)
  }
  function clear() {
    select(null)
    setPriority('')
    setStatus('')
  }
  const controls = (
    <div className="heat-toolbar">
      <div className="segments" role="group" aria-label="Map layers">
        {modes.map(([label, Icon]) => (
          <button key={label} aria-pressed={mode === label} onClick={() => setMode(label)}>
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      <div className="heat-filters">
        <select aria-label="Priority" value={priority} onChange={(e) => filter('priority', e.target.value)}>
          <option value="">All priorities</option>
          {priorities.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => filter('status', e.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {hasFilters && (
          <button className="icon-btn" onClick={clear} title="Clear filters" aria-label="Clear filters">
            <RotateCcw />
          </button>
        )}
      </div>
    </div>
  )
  const map = (
    <div className="heat-map-area" ref={mapRef}>
      <CampusMap
        bounds={boundary}
        tall
        focus={focus}
        viewKey={priority + status}
        wheelZoom={expanded}
        onOverview={() => select(null)}
      >
        <ScaleControl imperial={false} maxWidth={90} />
        <ReportPins items={visible} mode={mode} highlight={highlight} />
      </CampusMap>
      {!expanded && (
        <button
          className="map-expand"
          aria-label="Expand map"
          title="Expand map"
          onClick={() => setExpanded(true)}
        >
          <Maximize2 />
        </button>
      )}
      {selected && (
        <button className="location-back" onClick={() => select(null)} title="All locations">
          <ArrowLeft size={15} />
          <span>{selected.name}</span>
        </button>
      )}
      {!visible.length && (
        <div className="map-empty">
          <MapPinOff />
          <strong>{items.length ? 'No reports match these filters' : 'No pinned reports yet'}</strong>
          {hasFilters && (
            <button className="text-btn" onClick={clear}>
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  )
  const legend = (
    <div className="map-legend" role="group" aria-label="Filter by urgency">
      {priorities.map((p) => (
        <button
          key={p}
          aria-pressed={priority === p}
          className={'map-' + priorityTone[p]}
          onClick={() => filter('priority', priority === p ? '' : p)}
        >
          <i className="priority-dot" />
          {p}
          <strong>{count(visible, 'priority', p)}</strong>
        </button>
      ))}
    </div>
  )
  const overview = (
    <div className="heat-overview">
      {controls}
      <div className="heat-layout">
        <div className="heat-canvas">
          {map}
          {legend}
        </div>
        <LocationPanel locations={locations} selected={selected} select={select} onHighlight={setHighlight} />
      </div>
    </div>
  )
  return (
    <>
      <PageHeader
        title="Campus heatmap"
        subtitle={
          <span aria-live="polite">
            {visible.length} of {items.length} pinned reports
          </span>
        }
        action={
          <button className="btn secondary" disabled={refreshing} onClick={refresh}>
            <RefreshCw className={refreshing ? 'spin' : ''} />
            Refresh
          </button>
        }
      />
      {expanded ? (
        <Dialog title="Campus heatmap" onClose={() => setExpanded(false)} className="heat-dialog">
          {overview}
        </Dialog>
      ) : (
        overview
      )}
      <section className="heat-summary" aria-label="Filter reports by status">
        {statuses.map((s) => (
          <button key={s} aria-pressed={status === s} onClick={() => filter('status', status === s ? '' : s)}>
            <StatusBadge status={s} />
            <strong>{count(visible, 'status', s)}</strong>
          </button>
        ))}
      </section>
      <p className="muted small heat-note">
        Choose a location to zoom in. Select a pin or heat spot to see reports. Each group shows its highest
        priority.
      </p>
    </>
  )
}
export default function Heatmap() {
  const query = useData('/admin/heatmap'),
    boundary = useBoundary()
  return (
    <div className="stack heat-page">
      <Result query={boundary}>
        {(outline) => (
          <Result query={query}>
            {(data) => (
              <CampusHeatmap
                items={data.complaints}
                boundary={outline}
                refresh={() => {
                  query.refetch()
                  boundary.refetch()
                }}
                refreshing={query.isFetching || boundary.isFetching}
              />
            )}
          </Result>
        )}
      </Result>
    </div>
  )
}
