import { useData } from '../hooks/useData'
// Mirror the server's six-decimal pin tolerance and polygon checks before previewing an import.
function cross(a, b, p) {
  return (b.lng - a.lng) * (p.lat - a.lat) - (b.lat - a.lat) * (p.lng - a.lng)
}
function onSegment(a, b, p, tolerance = 0) {
  return (
    Math.abs(cross(a, b, p)) <= tolerance * Math.hypot(b.lng - a.lng, b.lat - a.lat) &&
    ['lat', 'lng'].every(
      (k) => p[k] >= Math.min(a[k], b[k]) - tolerance && p[k] <= Math.max(a[k], b[k]) + tolerance,
    )
  )
}
function intersects(a, b, c, d) {
  return (
    onSegment(a, b, c) ||
    onSegment(a, b, d) ||
    onSegment(c, d, a) ||
    onSegment(c, d, b) ||
    (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0)
  )
}
function coordinate(v, limit) {
  if (
    (typeof v !== 'number' && (typeof v !== 'string' || !v.trim())) ||
    !Number.isFinite(Number(v)) ||
    Math.abs(Number(v)) > limit
  )
    throw new Error('Each point needs a valid latitude and longitude.')
  return Number(v)
}
export function normalizeBoundary(value) {
  if (!Array.isArray(value) || value.length < 3 || value.length > 100)
    throw new Error('Choose between 3 and 100 points.')
  const points = value.map((p) => ({ lat: coordinate(p?.lat, 90), lng: coordinate(p?.lng, 180) }))
  const first = points[0],
    last = points.at(-1)
  if (first.lat === last.lat && first.lng === last.lng) points.pop()
  const n = points.length
  if (n < 3 || new Set(points.map((p) => [p.lat, p.lng].join(','))).size !== n)
    throw new Error('Choose at least three distinct points with no duplicates.')
  let area = 0
  for (let i = 0; i < n; i++) {
    const a = points[i],
      b = points[(i + 1) % n]
    area += cross(first, a, b)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue
      if (intersects(a, b, points[j], points[(j + 1) % n]))
        throw new Error('Boundary edges cannot cross. Move or reorder the points.')
    }
  }
  if (Math.abs(area) < 1e-14) throw new Error('The boundary must enclose an area.')
  return points
}
export function containsPoint(points, pin) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[j],
      b = points[i]
    if (onSegment(a, b, pin, 1e-6)) return true
    if (
      a.lat > pin.lat !== b.lat > pin.lat &&
      pin.lng < a.lng + ((b.lng - a.lng) * (pin.lat - a.lat)) / (b.lat - a.lat)
    )
      inside = !inside
  }
  return inside
}
export function useBoundary() {
  return useData('/config/boundary', 'boundary', { select: (data) => normalizeBoundary(data.boundary) })
}
