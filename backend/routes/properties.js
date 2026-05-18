const express = require('express');
const router = express.Router();
const { getAll, getById } = require('../models/property');
const { getByProperty, getAvailableYears } = require('../models/financialRecord');

router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const properties = getAll(db);
    res.json({ data: properties });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load properties' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const property = getById(db, req.params.id);
    if (!property) return res.status(404).json({ error: 'Property not found' });
    res.json({ data: property });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load property' });
  }
});

router.get('/:id/financials', (req, res) => {
  try {
    const db = req.app.locals.db;
    const property = getById(db, req.params.id);
    if (!property) return res.status(404).json({ error: 'Property not found' });

    const year = parseInt(req.query.year) || 2024;
    const records = getByProperty(db, req.params.id, year);
    const availableYears = getAvailableYears(db, req.params.id);

    res.json({ data: { property, year, availableYears, records } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load financials' });
  }
});

module.exports = router;
