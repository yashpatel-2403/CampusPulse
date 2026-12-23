const Complaint = require('../models/Complaint');
const { escapeRegExp } = require('../utils/validation');
const { badRequest } = require('../utils/http');

const SORTS = ['-createdAt', 'createdAt', '-updatedAt', 'updatedAt', '-priority', 'priority'];

function complaintQuery(query, { admin = false } = {}) {
  const filter = {};
  for (const key of ['status', 'priority', 'category', 'search', 'building', 'page', 'limit', 'sort']) {
    if (query[key] !== undefined && typeof query[key] !== 'string') {
      throw badRequest('Expected one value for ' + key);
    }
  }
  for (const key of ['status', 'priority', 'category']) {
    if (!query[key]) continue;
    if (!Complaint.schema.path(key).enumValues.includes(query[key])) throw badRequest('Invalid ' + key);
    filter[key] = query[key];
  }

  const match = text => ({ $regex: escapeRegExp(text.trim().slice(0, 100)), $options: 'i' });
  if (admin && query.building?.trim()) filter.building = match(query.building);
  if (query.search?.trim()) filter.$or = [{ title: match(query.search) }, { description: match(query.search) }];

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(admin ? 100 : 50, Math.max(1, parseInt(query.limit, 10) || 10));
  if (!Number.isSafeInteger((page - 1) * limit)) throw badRequest('Invalid page');
  const sort = SORTS.includes(query.sort) ? query.sort : '-createdAt';
  return { filter, page, limit, sort };
}

module.exports = { complaintQuery };
