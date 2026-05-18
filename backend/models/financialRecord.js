function getByProperty(db, propertyId, year) {
  return db.prepare(`
    SELECT month, category, subcategory, actual, budget
    FROM financial_records
    WHERE propertyId = ? AND year = ?
    ORDER BY month, category DESC, subcategory
  `).all(propertyId, year);
}

function getByFilter(db, { propertyId, year, month } = {}) {
  const conditions = [];
  const params = [];

  if (propertyId) { conditions.push('propertyId = ?'); params.push(propertyId); }
  if (year)       { conditions.push('year = ?');       params.push(year); }
  if (month)      { conditions.push('month = ?');      params.push(month); }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  return db.prepare(`
    SELECT propertyId, year, month, category, subcategory, actual, budget
    FROM financial_records ${where}
    ORDER BY propertyId, year, month, category DESC, subcategory
  `).all(...params);
}

function getAvailableYears(db, propertyId) {
  const rows = db.prepare(`
    SELECT DISTINCT year FROM financial_records
    WHERE propertyId = ?
    ORDER BY year DESC
  `).all(propertyId);
  return rows.map(r => r.year);
}

module.exports = { getByProperty, getByFilter, getAvailableYears };
