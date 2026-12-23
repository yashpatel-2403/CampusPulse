import { useState } from 'react'
import { CircleMarker, Tooltip, Marker, useMap } from 'react-leaflet'
import { divIcon } from 'leaflet'
import { MapPin, X } from 'lucide-react'
import { LD_BUILDINGS } from '../../constants/campus'
import { containsPoint, useBoundary } from '../../services/boundary'
import CampusMap from './CampusMap'
import { Result } from './index'

const marker = divIcon({ className: 'campus-marker', iconSize: [18, 18], iconAnchor: [9, 18] })
function Pins({ value, onChange, boundary, showWarning }) {
  const map = useMap()
  return (
    <>
      {LD_BUILDINGS.map((b) => (
        <CircleMarker
          key={b.name}
          center={b}
          radius={4}
          bubblingMouseEvents={false}
          eventHandlers={{
            click: () => {
              if (!containsPoint(boundary, b)) {
                onChange({ building: b.name })
                showWarning(
                  'This building has no pin inside the current campus boundary. Its name will be used.',
                )
                return
              }
              onChange({ building: b.name, lat: b.lat, lng: b.lng })
              map.panTo(b)
              showWarning('')
            },
          }}
          pathOptions={{ color: 'white', weight: 2, fillColor: '#603dea', fillOpacity: 1 }}
        >
          <Tooltip>{b.name}</Tooltip>
        </CircleMarker>
      ))}
      {value.lat != null && <Marker position={value} icon={marker} />}
    </>
  )
}
export default function CampusMapPicker({ value, onChange }) {
  const query = useBoundary()
  const [warning, setWarning] = useState('')
  function place(pin) {
    if (!containsPoint(query.data, pin)) {
      setWarning('Choose a spot inside the campus outline.')
      return
    }
    const distance = (b) =>
      Math.hypot(b.lat - pin.lat, (b.lng - pin.lng) * Math.cos((pin.lat * Math.PI) / 180))
    const nearest = LD_BUILDINGS.reduce((a, b) => (distance(a) <= distance(b) ? a : b))
    onChange({ ...pin, building: nearest.name })
    setWarning('')
  }
  return (
    <div className="stack">
      <p className="muted small">Or tap the map to pin a spot. We’ll select the nearest building.</p>
      <Result query={query}>
        {(boundary) => (
          <CampusMap bounds={boundary} pick={place}>
            <Pins value={value} boundary={boundary} onChange={onChange} showWarning={setWarning} />
          </CampusMap>
        )}
      </Result>
      {warning && (
        <p role="alert" className="error-text">
          {warning}
        </p>
      )}
      {value.lat != null && (
        <div className="between wrap-actions">
          <span className="inline-info">
            <MapPin />
            {value.lat}, {value.lng}
          </span>
          <button
            type="button"
            className="text-btn"
            onClick={() => {
              onChange({ building: '' })
              setWarning('')
            }}
          >
            <X />
            Clear pin
          </button>
        </div>
      )}
    </div>
  )
}
