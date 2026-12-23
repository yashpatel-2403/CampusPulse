import { useState } from 'react'
import { Marker } from 'react-leaflet'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowUp, ArrowDown, Plus, Pencil, Trash2, Save, RotateCcw, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { DEFAULT_LDCE_BOUNDARY } from '../../constants/campus'
import { normalizeBoundary, useBoundary } from '../../services/boundary'
import { getErrorMessage } from '../../utils/errorHandler'
import api from '../../services/api'
import { Dialog, PageHeader, Result } from '../../components/ui'
import CampusMap, { coordinates, numberIcon } from '../../components/ui/CampusMap'

function PointDialog({ point, onClose, apply }) {
  return (
    <Dialog onClose={onClose} title={point ? 'Edit coordinates' : 'Add coordinates'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          apply({ lat: Number(data.get('lat')), lng: Number(data.get('lng')) })
        }}
      >
        <label className="field">
          Latitude
          <input name="lat" type="number" step="any" required min="-90" max="90" defaultValue={point?.lat} />
        </label>
        <label className="field">
          Longitude
          <input
            name="lng"
            type="number"
            step="any"
            required
            min="-180"
            max="180"
            defaultValue={point?.lng}
          />
        </label>
        <button className="btn">
          <Check />
          Apply point
        </button>
      </form>
    </Dialog>
  )
}
function Editor({ saved }) {
  const { user } = useAuth()
  const client = useQueryClient()
  const [draft, setDraft] = useState(null)
  const [view, setView] = useState(null)
  const [mode, setMode] = useState('View')
  const [editing, setEditing] = useState(null)
  const [reset, setReset] = useState(false)
  const [json, setJson] = useState(null)
  const points = draft ?? saved
  let warning = ''
  try {
    normalizeBoundary(points)
  } catch (e) {
    warning = e.message
  }
  const save = useMutation({
    mutationFn: () => api.put('/config/boundary', { boundary: normalizeBoundary(points) }),
    onSuccess: ({ data }) => {
      client.setQueryData(['boundary', user._id, '/config/boundary'], data)
      setDraft(null)
      setView(null)
      setJson(null)
      setMode('View')
      toast.success('Campus boundary saved')
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  })
  function change(next, refit = false) {
    if (save.isPending) return
    if (next.length > 100) {
      toast.error('Use up to 100 points.')
      return
    }
    setDraft(next)
    if (refit) setView(next)
  }
  function replace(i, p) {
    const next = [...points]
    next[i] = p
    change(next)
  }
  function reorder(i, offset) {
    const next = [...points]
    next.splice(i + offset, 0, ...next.splice(i, 1))
    change(next)
  }
  function preview() {
    try {
      const next = normalizeBoundary(JSON.parse(json))
      change(next, true)
      setJson(null)
    } catch (e) {
      toast.error(e instanceof SyntaxError ? 'Enter a valid JSON array.' : e.message)
    }
  }
  return (
    <>
      <div className="panel stack">
        <div className="between wrap-actions">
          <div className="segments">
            {['View', 'Add', 'Move'].map((v) => (
              <button key={v} aria-pressed={mode === v} onClick={() => setMode(v)}>
                {v}
              </button>
            ))}
          </div>
          <div className="actions wrap-actions">
            <button disabled={save.isPending} className="btn secondary" onClick={() => setReset(true)}>
              <RotateCcw />
              Reset to default
            </button>
            <button
              disabled={save.isPending || !draft || !!warning || json !== null}
              className="btn"
              onClick={() => save.mutate()}
            >
              <Save />
              {save.isPending ? 'Saving…' : 'Save boundary'}
            </button>
          </div>
        </div>
        <p className="muted">
          {mode === 'View'
            ? 'The outlined area defines where students can pin issues.'
            : mode === 'Add'
              ? 'Click the map to add the next point in sequence.'
              : 'Drag a numbered point to reposition it.'}
        </p>
        {draft && (
          <div className="between wrap-actions">
            <span className="pill gold">Unsaved changes</span>
            <button
              className="text-btn"
              disabled={save.isPending}
              onClick={() => {
                setDraft(null)
                setView(null)
                setJson(null)
              }}
            >
              Discard changes
            </button>
          </div>
        )}
        {warning && (
          <p className="error-text" role="alert">
            {warning}
          </p>
        )}
        <CampusMap
          bounds={view || saved}
          outline={points}
          pick={mode === 'Add' ? (p) => change([...points, p]) : undefined}
          tall
        >
          {points.map((p, i) => (
            <Marker
              key={i}
              position={p}
              icon={numberIcon(i + 1, i ? 'purple' : 'blue')}
              draggable={mode === 'Move' && !save.isPending}
              eventHandlers={{ dragend: (e) => replace(i, coordinates(e.target.getLatLng())) }}
            />
          ))}
        </CampusMap>
      </div>
      <div className="twocol">
        <section className="panel stack">
          <div className="between wrap-actions">
            <h2>Points ({points.length})</h2>
            <button
              className="text-btn"
              onClick={() => setEditing(points.length)}
              disabled={save.isPending || points.length >= 100}
            >
              <Plus />
              Add manually
            </button>
          </div>
          <div className="point-list">
            {points.map((p, i) => (
              <div className="between point-row" key={i}>
                <span>
                  <strong>{i + 1}.</strong> {p.lat.toFixed(6)}, {p.lng.toFixed(6)}
                </span>
                <div className="actions">
                  <button
                    aria-label={'Move point ' + (i + 1) + ' up'}
                    className="icon-btn"
                    disabled={!i || save.isPending}
                    onClick={() => reorder(i, -1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    aria-label={'Move point ' + (i + 1) + ' down'}
                    className="icon-btn"
                    disabled={i === points.length - 1 || save.isPending}
                    onClick={() => reorder(i, 1)}
                  >
                    <ArrowDown />
                  </button>
                  <button
                    aria-label={'Edit point ' + (i + 1)}
                    className="icon-btn"
                    disabled={save.isPending}
                    onClick={() => setEditing(i)}
                  >
                    <Pencil />
                  </button>
                  <button
                    aria-label={'Remove point ' + (i + 1)}
                    disabled={points.length <= 3 || save.isPending}
                    className="icon-btn danger-text"
                    onClick={() => change(points.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="panel stack">
          <h2>Boundary JSON</h2>
          <p className="muted small">
            Copy the points to export them, or paste an array of latitude and longitude pairs to preview a
            replacement.
          </p>
          <textarea
            aria-label="Boundary JSON"
            spellCheck={false}
            disabled={save.isPending}
            rows={7}
            value={json ?? JSON.stringify(points, null, 2)}
            onChange={(e) => setJson(e.target.value)}
          />
          {json !== null && (
            <div className="actions wrap-actions">
              <button className="btn secondary" onClick={() => setJson(null)}>
                Cancel
              </button>
              <button className="btn" onClick={preview}>
                Preview import
              </button>
            </div>
          )}
        </section>
      </div>
      {editing !== null && (
        <PointDialog
          point={points[editing]}
          apply={(p) => {
            replace(editing, p)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {reset && (
        <Dialog title="Use the default outline?" onClose={() => setReset(false)}>
          <p>Your draft will be replaced. The new outline will apply only after you save.</p>
          <div className="actions end">
            <button className="btn secondary" onClick={() => setReset(false)}>
              Cancel
            </button>
            <button
              className="btn"
              onClick={() => {
                change(DEFAULT_LDCE_BOUNDARY, true)
                setJson(null)
                setReset(false)
              }}
            >
              Reset draft
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
export default function BoundaryEditor() {
  const query = useBoundary()
  return (
    <div className="stack">
      <PageHeader title="Campus boundary" subtitle="Set the permitted area for map pins." />
      <Result query={query}>{(saved) => <Editor saved={saved} />}</Result>
    </div>
  )
}
