import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Polygon, useMapEvents } from 'react-leaflet'
import { divIcon } from 'leaflet'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import './campusMap.css'

const MAX_ZOOM = 19
const overview = { padding: [28, 28], maxZoom: 18, animate: false }

export function numberIcon(count, tone = 'green', extraClass = '') {
  const size = count < 100 ? 22 : 28
  return divIcon({
    className: 'map-count map-' + tone + ' ' + extraClass,
    html: String(Number(count)),
    iconSize: [size, size],
  })
}
export function coordinates({ lat, lng }) {
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
}

function Viewport({ bounds, pick, focus, viewKey }) {
  const map = useMapEvents({ click: (e) => pick?.(coordinates(e.latlng)) })
  useEffect(() => {
    // Recompute the widest view from the actual map size, including after rotation or expansion.
    function fit() {
      const { clientWidth, clientHeight } = map.getContainer()
      if (clientWidth < 64 || clientHeight < 64) return
      map.invalidateSize({ animate: false })
      // Leaflet's getBoundsZoom clamps to the previous minimum, which may be too close on a phone.
      map.setMinZoom(0)
      const padding = overview.padding.map((value) => value * 2)
      const min = Math.min(overview.maxZoom, map.getBoundsZoom(bounds, false, padding))
      map.fitBounds(focus || bounds, focus ? { ...overview, maxZoom: MAX_ZOOM } : overview)
      map.setMinZoom(min)
    }
    const resize = new ResizeObserver(fit)
    resize.observe(map.getContainer())
    return () => resize.disconnect()
  }, [map, bounds, focus, viewKey])
  return null
}

function MapButtons({ map, bounds, onOverview }) {
  const [zoom, setZoom] = useState(map.getZoom())
  const [min, setMin] = useState(map.getMinZoom())
  useEffect(() => {
    function update() {
      setZoom(map.getZoom())
      setMin(map.getMinZoom())
    }
    update()
    map.on('zoomend zoomlevelschange', update)
    return () => {
      map.off('zoomend zoomlevelschange', update)
    }
  }, [map])
  function recenter() {
    map.closePopup()
    map.fitBounds(bounds, overview)
    onOverview?.()
  }
  return (
    <div className="map-buttons" role="group" aria-label="Map controls">
      <div>
        <button
          type="button"
          title="Zoom in"
          aria-label="Zoom in"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => map.zoomIn()}
        >
          <Plus />
        </button>
        <button
          type="button"
          title="Zoom out"
          aria-label="Zoom out"
          disabled={zoom <= min}
          onClick={() => map.zoomOut()}
        >
          <Minus />
        </button>
      </div>
      <button type="button" title="Fit campus" aria-label="Fit campus" onClick={recenter}>
        <LocateFixed />
      </button>
    </div>
  )
}

export default function CampusMap({
  bounds,
  outline = bounds,
  pick,
  children,
  tall,
  focus,
  viewKey,
  onOverview,
  wheelZoom = false,
}) {
  const [map, setMap] = useState(null)
  const [tileError, setTileError] = useState(false)
  return (
    <div className="map-frame">
      <MapContainer
        ref={setMap}
        className={'campus-map' + (tall ? ' tall' : '')}
        bounds={bounds}
        boundsOptions={overview}
        zoomControl={false}
        zoomSnap={0.25}
        zoomDelta={0.5}
        maxZoom={MAX_ZOOM}
        bounceAtZoomLimits={false}
        trackResize={false}
        scrollWheelZoom={wheelZoom}
        wheelPxPerZoomLevel={120}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={MAX_ZOOM}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          eventHandlers={{ tileerror: () => setTileError(true), tileload: () => setTileError(false) }}
        />
        {outline.length >= 3 && (
          <Polygon
            positions={outline}
            interactive={false}
            pathOptions={{ color: '#6446da', weight: 2, dashArray: '6 5', fillOpacity: 0.055 }}
          />
        )}
        <Viewport bounds={bounds} pick={pick} focus={focus} viewKey={viewKey} />
        {children}
      </MapContainer>
      {map && <MapButtons map={map} bounds={bounds} onOverview={onOverview} />}
      {tileError && (
        <small className="map-warning" role="status">
          Map tiles unavailable. Check your connection.
        </small>
      )}
    </div>
  )
}
