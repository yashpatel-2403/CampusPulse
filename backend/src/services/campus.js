const CampusConfig = require('../models/CampusConfig');
const { parseCoordinates } = require('../utils/validation');
const { badRequest } = require('../utils/http');

const DEFAULT_BOUNDARY = [
  { lat: 23.035306, lng: 72.544258 },
  { lat: 23.035728, lng: 72.548643 },
  { lat: 23.031532, lng: 72.549807 },
  { lat: 23.031288, lng: 72.544277 },
];

async function getCampusBoundary() {
  const config = await CampusConfig.findOne({ key: 'campus' }).lean();
  return config?.boundary?.length >= 3 ? config.boundary : DEFAULT_BOUNDARY;
}

function cross(a, b, p) {
  return (b.lng - a.lng) * (p.lat - a.lat) - (b.lat - a.lat) * (p.lng - a.lng);
}

function onSegment(a, b, p, tolerance = 0) {
  const length = Math.hypot(b.lng - a.lng, b.lat - a.lat);
  return Math.abs(cross(a, b, p)) <= tolerance * length &&
    p.lng >= Math.min(a.lng, b.lng) - tolerance && p.lng <= Math.max(a.lng, b.lng) + tolerance &&
    p.lat >= Math.min(a.lat, b.lat) - tolerance && p.lat <= Math.max(a.lat, b.lat) + tolerance;
}

function intersects(a, b, c, d) {
  return onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b) ||
    (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0);
}

function normalizeBoundary(boundary) {
  if (!Array.isArray(boundary) || boundary.length < 3 || boundary.length > 100) {
    throw badRequest('Boundary must contain between 3 and 100 points');
  }
  const points = boundary.map(point => parseCoordinates(point?.lat, point?.lng));
  if (points.some(point => point.lat === null)) throw badRequest('Boundary coordinates are required');
  const first = points[0], last = points[points.length - 1];
  if (last.lat === first.lat && last.lng === first.lng) points.pop();
  const n = points.length;
  if (n < 3 || new Set(points.map(p => [p.lat, p.lng].join(','))).size !== n) {
    throw badRequest('Boundary must have distinct points');
  }

  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[(i + 1) % n];
    area += cross(first, a, b);
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // Adjacent edges share a vertex.
      if (intersects(a, b, points[j], points[(j + 1) % n])) {
        throw badRequest('Boundary edges must not cross');
      }
    }
  }
  if (Math.abs(area) < 1e-14) throw badRequest('Boundary must enclose an area');
  return points;
}

function containsPoint(points, pin) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[j], b = points[i];
    // The map rounds pins to six decimal places.
    if (onSegment(a, b, pin, 1e-6)) return true;
    if ((a.lat > pin.lat) !== (b.lat > pin.lat) &&
        pin.lng < a.lng + (b.lng - a.lng) * (pin.lat - a.lat) / (b.lat - a.lat)) {
      inside = !inside;
    }
  }
  return inside;
}

async function validatePin(lat, lng, previous) {
  const pin = parseCoordinates(lat, lng);
  // Building-only complaints and unchanged historical pins remain editable.
  if (pin.lat === null || (pin.lat === previous?.lat && pin.lng === previous?.lng)) return pin;
  if (!containsPoint(await getCampusBoundary(), pin)) throw badRequest('Please choose a location inside campus');
  return pin;
}

module.exports = { getCampusBoundary, normalizeBoundary, containsPoint, validatePin };
