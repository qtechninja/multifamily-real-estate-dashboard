function getAll(db) {
  return db.prepare('SELECT * FROM properties ORDER BY name').all();
}

function getById(db, id) {
  return db.prepare('SELECT * FROM properties WHERE id = ?').get(id);
}

function getAllWithFinancials(db, year) {
  return db.prepare(`
    SELECT
      p.id, p.name, p.address, p.propertyManager, p.purchasePrice, p.units, p.yearBuilt,
      SUM(CASE WHEN f.category = 'Revenue' THEN f.actual ELSE 0 END) AS actualRevenue,
      SUM(CASE WHEN f.category = 'Revenue' THEN f.budget ELSE 0 END) AS budgetRevenue,
      SUM(CASE WHEN f.category = 'Expenses' THEN f.actual ELSE 0 END) AS actualExpenses,
      SUM(CASE WHEN f.category = 'Expenses' THEN f.budget ELSE 0 END) AS budgetExpenses
    FROM properties p
    LEFT JOIN financial_records f ON p.id = f.propertyId AND f.year = ?
    GROUP BY p.id
    ORDER BY p.name
  `).all(year);
}

module.exports = { getAll, getById, getAllWithFinancials };
