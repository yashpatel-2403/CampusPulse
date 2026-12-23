const CampusConfig = require('../models/CampusConfig');
const { sendError } = require('../utils/http');
const { getCampusBoundary, normalizeBoundary } = require('../services/campus');

exports.getBoundary = async (req, res) => {
  try {
    res.json({ success: true, boundary: await getCampusBoundary() });
  } catch (err) {
    sendError(res, err);
  }
};

exports.updateBoundary = async (req, res) => {
  try {
    const normalized = normalizeBoundary(req.body.boundary);
    const config = await CampusConfig.findOneAndUpdate(
      { key: 'campus' },
      { $set: { boundary: normalized }, $setOnInsert: { key: 'campus' } },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ success: true, boundary: config.boundary });
  } catch (err) {
    sendError(res, err);
  }
};

