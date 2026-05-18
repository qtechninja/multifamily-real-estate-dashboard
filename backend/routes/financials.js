const express = require('express');
const router = express.Router();
const { getByFilter } = require('../models/financialRecord');

router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { propertyId, year, month } = req.query;

    const filter = {};
    if (propertyId) filter.propertyId = parseInt(propertyId);
    if (year)       filter.year = parseInt(year);
    if (month)      filter.month = parseInt(month);

    const records = getByFilter(db, filter);
    res.json({ data: { records } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load financials' });
  }
});

module.exports = router;
