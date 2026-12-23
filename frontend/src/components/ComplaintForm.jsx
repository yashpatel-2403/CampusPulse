import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, MapPin, ImagePlus, Check, Trash2, Send, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useRefresh } from '../hooks/useData'
import { getErrorMessage } from '../utils/errorHandler'
import { PageHeader, Load, CategoryIcon } from './ui'
import { categories, categoryNames, categoryLabel } from '../constants/complaints'
import { BUILDING_NAMES } from '../constants/campus'
import ErrorBoundary from './ErrorBoundary'
const MapPicker = lazy(() => import('./ui/CampusMapPicker'))
const steps = ['Details', 'Location', 'Review']
function Photo({ existing, file, onFile, removed, onRemove }) {
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  function choose(e) {
    const next = e.target.files?.[0]
    e.target.value = ''
    if (!next) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type) || !next.size || next.size > 5242880) {
      toast.error('Choose a JPG, PNG or WebP image up to 5 MB.')
      return
    }
    onFile(next)
  }
  const src = preview || (!removed && existing)
  return (
    <div className="stack">
      <h3>
        Photo <span className="muted small">(optional)</span>
      </h3>
      {src && <img className="attachment" src={src} alt="Attachment preview" />}
      <label className="upload">
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} />
        <ImagePlus />
        <strong>{src ? 'Replace photo' : 'Choose a photo'}</strong>
        <small>JPG, PNG or WebP up to 5 MB</small>
      </label>
      {src && (
        <button
          type="button"
          className="text-btn danger-text"
          onClick={() => {
            onFile(null)
            onRemove(true)
          }}
        >
          <Trash2 />
          Remove photo
        </button>
      )}
      {existing && (removed || file) && (
        <button
          type="button"
          className="text-btn"
          onClick={() => {
            onFile(null)
            onRemove(false)
          }}
        >
          <RotateCcw />
          Restore original photo
        </button>
      )}
    </div>
  )
}
export default function ComplaintForm({ item, initialCategory }) {
  const [step, setStep] = useState(0)
  const [title, setTitle] = useState(item?.title || '')
  const [category, setCategory] = useState(item?.category || initialCategory || '')
  const [description, setDescription] = useState(item?.description || '')
  const [location, setLocation] = useState({ building: item?.building || '', ...item?.coordinates })
  const [file, setFile] = useState(null),
    [removed, setRemoved] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { state } = useLocation()
  const refresh = useRefresh()
  const changeStep = (i) => {
    setError('')
    setStep(i)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const save = useMutation({
    mutationFn: () => {
      const body = new FormData()
      for (const [key, value] of Object.entries({
        title: title.trim(),
        category,
        description: description.trim(),
        building: location.building,
        lat: location.lat ?? '',
        lng: location.lng ?? '',
      }))
        body.append(key, value)
      if (file) body.append('image', file)
      else if (item?.imageUrl && removed) body.append('removeImage', 'true')
      const config = { timeout: 60000 }
      return item ? api.put('/complaints/' + item._id, body, config) : api.post('/complaints', body, config)
    },
    onSuccess: ({ data }) => {
      refresh()
      toast.success(item ? 'Changes saved' : 'Complaint submitted')
      navigate('/dashboard/complaints/' + data.complaint._id, { replace: true, state })
    },
    onError: (e) => setError(getErrorMessage(e)),
  })
  function submit(e) {
    e.preventDefault()
    if (save.isPending) return
    if (!title.trim() || !description.trim() || !category) {
      setStep(0)
      setError('Add a title, choose a category and describe the issue.')
      return
    }
    if (step > 0 && (!location.building || location.building === 'Unknown')) {
      setStep(1)
      setError('Choose a building or pin a location.')
      return
    }
    if (step < 2) changeStep(step + 1)
    else {
      setError('')
      save.mutate()
    }
  }
  return (
    <div className="stack report-form">
      <PageHeader
        title={item ? 'Edit complaint' : 'New complaint'}
        subtitle={item ? 'Update your report while it’s pending.' : 'Tell us what needs attention on campus.'}
      />
      <form className="panel stack" onSubmit={submit}>
        <ol className="form-steps">
          {steps.map((name, i) => (
            <li key={name} aria-current={i === step ? 'step' : undefined} className={i <= step ? 'done' : ''}>
              {i < step ? (
                <button
                  type="button"
                  onClick={() => changeStep(i)}
                  aria-label={'Edit ' + name.toLowerCase()}
                  disabled={save.isPending}
                >
                  <span>
                    <Check size={16} />
                  </span>
                  {name}
                </button>
              ) : (
                <>
                  <span>{i + 1}</span>
                  {name}
                </>
              )}
            </li>
          ))}
        </ol>
        {step === 0 && (
          <>
            <label className="field">
              Complaint title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="e.g. Weak Wi-Fi in the library"
                required
              />
            </label>
            <fieldset>
              <legend className="field">Category</legend>
              <div className="choices">
                {categoryNames.map((name) => {
                  const [Icon, tone] = categories[name]
                  return (
                    <label key={name}>
                      <input
                        type="radio"
                        className="sr-only"
                        required
                        name="category"
                        value={name}
                        checked={category === name}
                        onChange={() => setCategory(name)}
                      />
                      <span className={'icon-tile ' + tone}>
                        <Icon />
                      </span>
                      {categoryLabel(name)}
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <label className="field">
              Description
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                placeholder="Describe the problem and how it affects you."
                required
              />
              <small>{description.length} / 1000 characters</small>
            </label>
          </>
        )}
        {step === 1 && (
          <>
            <label className="field">
              Building
              <select
                value={location.building}
                onChange={(e) => {
                  setError('')
                  setLocation({ building: e.target.value })
                }}
              >
                <option value="">Choose a building</option>
                {[...new Set([...BUILDING_NAMES, item?.building].filter(Boolean))].map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>
            <ErrorBoundary fallback={<p className="muted">Map unavailable. Choose a building above.</p>}>
              <Suspense fallback={<Load text="Loading campus map…" />}>
                <MapPicker value={location} onChange={setLocation} />
              </Suspense>
            </ErrorBoundary>
          </>
        )}
        {step === 2 && (
          <>
            <div className="review-box stack">
              <div className="actions">
                <CategoryIcon name={category} />
                <strong>{categoryLabel(category)}</strong>
              </div>
              <h2>{title.trim()}</h2>
              <p className="description">{description.trim()}</p>
              <p className="inline-info">
                <MapPin />
                {location.building}
                {location.lat != null ? ' · Pin attached' : ''}
              </p>
            </div>
            <Photo
              existing={item?.imageUrl}
              file={file}
              onFile={setFile}
              removed={removed}
              onRemove={setRemoved}
            />
          </>
        )}
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        <div className="between wrap-actions">
          {step === 0 ? (
            <Link
              to={
                item
                  ? '/dashboard/complaints/' + item._id
                  : { pathname: '/dashboard/complaints', search: state?.listSearch }
              }
              state={item ? state : undefined}
              className="btn secondary"
            >
              Cancel
            </Link>
          ) : (
            <button
              type="button"
              className="btn secondary"
              onClick={() => changeStep(step - 1)}
              disabled={save.isPending}
            >
              <ArrowLeft />
              Back
            </button>
          )}
          <button className="btn" type="submit" disabled={save.isPending}>
            {step < 2 ? (
              <>
                Continue
                <ArrowRight />
              </>
            ) : (
              <>
                <Send />
                {save.isPending ? 'Saving…' : item ? 'Save changes' : 'Submit complaint'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
