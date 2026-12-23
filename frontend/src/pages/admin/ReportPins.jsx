import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { divIcon } from 'leaflet'
import { Marker, Popup, Tooltip, useMap, useMapEvent } from 'react-leaflet'
import { ArrowUpRight, ZoomIn } from 'lucide-react'
import { numberIcon } from '../../components/ui/CampusMap'
import { priorities, priorityTone } from '../../constants/complaints'

const spacing = 30

// Check adjacent cells as well so two pins just across a grid line don't cover one another.
function groupPins(map, items, zoom) {
  const cells = new Map()
  const groups = []
  for (const item of items) {
    const point = map.project(item.coordinates, zoom)
    const x = Math.floor(point.x / spacing),
      y = Math.floor(point.y / spacing)
    let group
    for (let i = x - 1; i <= x + 1 && !group; i++) {
      for (let j = y - 1; j <= y + 1 && !group; j++) {
        group = cells.get(i + ':' + j)?.find((g) => point.distanceTo(g.anchor) < spacing)
      }
    }
    if (!group) {
      group = { anchor: point, points: [], x: 0, y: 0, rank: 0 }
      const key = x + ':' + y
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(group)
      groups.push(group)
    }
    group.points.push(item)
    group.x += point.x
    group.y += point.y
    group.rank = Math.max(group.rank, priorities.indexOf(item.priority))
  }
  return groups.map(({ points, x, y, rank }) => {
    const count = points.length
    const tone = priorityTone[priorities[rank]]
    const size = Math.min(152, 62 + Math.sqrt(count) * 18 + rank * 5)
    return {
      points,
      tone,
      position: map.unproject([x / count, y / count], zoom),
      heatIcon: divIcon({ className: 'heat-spot map-' + tone, iconSize: [size, size] }),
    }
  })
}

export function ReportLink({ item, showBuilding }) {
  return (
    <Link to={'/admin/complaints/' + item._id} className="map-report-link">
      <span className={'priority-dot map-' + priorityTone[item.priority]} />
      <span>
        <strong>{item.title}</strong>
        <small>
          {showBuilding && item.building + ' · '}
          {item.priority} · {item.status}
        </small>
      </span>
      <ArrowUpRight size={15} />
    </Link>
  )
}

function ReportMarker({ group, highlighted, mode }) {
  const map = useMap()
  const { points, tone, position } = group
  const count = points.length
  const building = points[0].building
  const sameBuilding = points.every((p) => p.building === building)
  const title = sameBuilding ? building : count + ' nearby reports'
  const label = count === 1 ? points[0].title : title
  const markerRef = useRef(null)
  useEffect(() => {
    // Name Leaflet's button without triggering a second, native browser tooltip.
    markerRef.current?.getElement()?.setAttribute('aria-label', label)
  }, [label])
  const icon = useMemo(() => {
    const highlight = highlighted ? ' is-highlighted' : ''
    if (mode === 'Heat')
      return divIcon({ className: 'heat-target map-' + tone + highlight, iconSize: [26, 26] })
    if (count === 1)
      return divIcon({ className: 'map-count single-pin map-' + tone + highlight, iconSize: [16, 16] })
    return numberIcon(count, tone, 'group-pin' + highlight)
  }, [tone, count, highlighted, mode])
  const canSeparate =
    count > 1 &&
    map.getZoom() < map.getMaxZoom() &&
    points.some(
      (p) =>
        p.coordinates.lat !== points[0].coordinates.lat || p.coordinates.lng !== points[0].coordinates.lng,
    )
  function zoomCloser() {
    map.closePopup()
    map.fitBounds(
      points.map((p) => p.coordinates),
      { padding: [55, 55], maxZoom: map.getMaxZoom() },
    )
  }
  return (
    <Marker ref={markerRef} position={position} icon={icon} riseOnHover zIndexOffset={highlighted ? 500 : 0}>
      <Tooltip direction="top" offset={[0, -12]}>
        {label}
      </Tooltip>
      <Popup
        className="report-popup"
        minWidth={160}
        maxWidth={240}
        autoPanPaddingTopLeft={[62, 62]}
        autoPanPaddingBottomRight={[12, 16]}
      >
        <div className="pin-popup">
          <strong>{title}</strong>
          {canSeparate && (
            <button className="text-btn" onClick={zoomCloser}>
              <ZoomIn />
              Separate pins
            </button>
          )}
          <div>
            {points.map((p) => (
              <ReportLink key={p._id} item={p} showBuilding={!sameBuilding} />
            ))}
          </div>
        </div>
      </Popup>
    </Marker>
  )
}

export default function ReportPins({ items, mode, highlight }) {
  const map = useMap()
  const [zoom, setZoom] = useState(() => map.getZoom())
  useMapEvent('zoomend', () => setZoom(map.getZoom()))
  const groups = useMemo(() => groupPins(map, items, zoom), [map, items, zoom])
  return (
    <>
      {mode !== 'Pins' &&
        groups.map((group) => (
          <Marker
            key={'heat' + group.points[0]._id}
            position={group.position}
            pane="overlayPane"
            interactive={false}
            keyboard={false}
            icon={group.heatIcon}
          />
        ))}
      {groups.map((group) => (
        <ReportMarker
          key={group.points[0]._id + ':' + group.points.length}
          group={group}
          highlighted={!!highlight && group.points.some((p) => p.building === highlight)}
          mode={mode}
        />
      ))}
    </>
  )
}
