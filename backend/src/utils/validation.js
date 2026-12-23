const mongoose = require('mongoose');
const { badRequest } = require('./http');

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidObjectId(value) {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
}

function parseCoordinate(value, limit) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) {
    throw badRequest('Invalid latitude or longitude');
  }
  const number = Number(value);
  if (!Number.isFinite(number) || Math.abs(number) > limit) {
    throw badRequest('Invalid latitude or longitude');
  }
  return number;
}

function parseCoordinates(lat, lng) {
  const missing = (value) => value === undefined || value === null || value === '';
  if (missing(lat) && missing(lng)) return { lat: null, lng: null };
  if (missing(lat) || missing(lng)) throw badRequest('Latitude and longitude must be provided together');
  return { lat: parseCoordinate(lat, 90), lng: parseCoordinate(lng, 180) };
}

module.exports = { escapeRegExp, isValidObjectId, parseCoordinates };

