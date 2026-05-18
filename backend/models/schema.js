function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      propertyManager TEXT NOT NULL,
      purchasePrice REAL NOT NULL,
      units INTEGER NOT NULL,
      yearBuilt INTEGER NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS financial_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      propertyId INTEGER NOT NULL REFERENCES properties(id),
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      actual REAL NOT NULL,
      budget REAL NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_fin_property_year ON financial_records(propertyId, year);
    CREATE INDEX IF NOT EXISTS idx_fin_year ON financial_records(year);
  `);
}

module.exports = { initSchema };
