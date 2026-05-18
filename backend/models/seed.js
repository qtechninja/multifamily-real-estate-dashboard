const PROPERTIES = [
  { name: 'Sunset Apartments', address: '125 N Oak Street, Phoenix, AZ 85001', propertyManager: 'John Davis', purchasePrice: 12100000, units: 72, yearBuilt: 2018 },
  { name: 'Riverside Commons', address: '400 River Boulevard, Austin, TX 78701', propertyManager: 'Sarah Chen', purchasePrice: 22750000, units: 96, yearBuilt: 2015 },
  { name: 'Maple Grove', address: '890 Maple Avenue, Denver, CO 80202', propertyManager: 'Mike Williams', purchasePrice: 8600000, units: 48, yearBuilt: 2020 },
  { name: 'Harbor View', address: '55 Harbor Drive, Miami, FL 33101', propertyManager: 'Lisa Martinez', purchasePrice: 29800000, units: 120, yearBuilt: 2012 },
  { name: 'Oak Park Residences', address: '230 Park Lane, Nashville, TN 37201', propertyManager: 'Tom Anderson', purchasePrice: 12750000, units: 64, yearBuilt: 2017 },
];

// Base monthly values per property (propertyId → subcategory → base $)
const BASES = {
  1: { 'Rental Income': 89000, 'Other Income': 4200, 'G&A': 5100, 'R&M': 7800, 'Admin': 6200, 'Utilities': 8500 },
  2: { 'Rental Income': 138000, 'Other Income': 6000, 'G&A': 7500, 'R&M': 11500, 'Admin': 9000, 'Utilities': 13000 },
  3: { 'Rental Income': 63000, 'Other Income': 2800, 'G&A': 3800, 'R&M': 5800, 'Admin': 4800, 'Utilities': 6800 },
  4: { 'Rental Income': 183000, 'Other Income': 8500, 'G&A': 9800, 'R&M': 14500, 'Admin': 11500, 'Utilities': 17500 },
  5: { 'Rental Income': 81000, 'Other Income': 3800, 'G&A': 5200, 'R&M': 8200, 'Admin': 6800, 'Utilities': 9500 },
};

// Monthly multipliers for seasonal variation (index 0 = January)
const MULT = {
  'Rental Income': [0.97, 0.97, 0.98, 0.99, 1.01, 1.02, 1.03, 1.02, 1.01, 1.00, 0.99, 0.98],
  'Other Income':  [0.88, 0.90, 0.95, 1.00, 1.05, 1.12, 1.15, 1.10, 1.03, 1.00, 0.92, 0.90],
  'G&A':           [0.98, 0.97, 0.99, 1.00, 1.01, 1.02, 1.01, 1.00, 1.00, 1.01, 1.00, 1.05],
  'R&M':           [0.88, 0.87, 0.92, 1.05, 1.10, 1.18, 1.22, 1.15, 1.05, 0.98, 0.93, 0.90],
  'Admin':         [0.98, 0.98, 0.99, 1.00, 1.01, 1.01, 1.01, 1.00, 1.00, 1.01, 1.01, 1.05],
  'Utilities':     [1.18, 1.15, 1.08, 0.95, 0.88, 0.92, 1.08, 1.12, 0.98, 0.88, 1.00, 1.18],
};

const SUBCATEGORIES = [
  { subcategory: 'Rental Income', category: 'Revenue' },
  { subcategory: 'Other Income', category: 'Revenue' },
  { subcategory: 'G&A', category: 'Expenses' },
  { subcategory: 'R&M', category: 'Expenses' },
  { subcategory: 'Admin', category: 'Expenses' },
  { subcategory: 'Utilities', category: 'Expenses' },
];

function generateRecords(propertyId, year, yearScale) {
  const records = [];
  const bases = BASES[propertyId];
  for (let month = 1; month <= 12; month++) {
    const m = month - 1;
    for (const { subcategory, category } of SUBCATEGORIES) {
      const base = Math.round(bases[subcategory] * yearScale);
      const actual = Math.round(base * MULT[subcategory][m]);
      const budget = base; // flat monthly budget
      records.push({ propertyId, year, month, category, subcategory, actual, budget });
    }
  }
  return records;
}

function seedDatabase(db) {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM properties').get();
  if (count.cnt > 0) return; // already seeded

  const insertProperty = db.prepare(`
    INSERT INTO properties (name, address, propertyManager, purchasePrice, units, yearBuilt)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertRecord = db.prepare(`
    INSERT INTO financial_records (propertyId, year, month, category, subcategory, actual, budget)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const runSeed = db.transaction(() => {
    for (const p of PROPERTIES) {
      const result = insertProperty.run(p.name, p.address, p.propertyManager, p.purchasePrice, p.units, p.yearBuilt);
      const propertyId = result.lastInsertRowid;

      // 2024 data (full year)
      const records2024 = generateRecords(propertyId, 2024, 1.0);
      // 2023 data (96% revenue, 99% expenses vs 2024 base)
      const records2023 = generateRecords(propertyId, 2023, 0.96);

      for (const r of [...records2024, ...records2023]) {
        insertRecord.run(r.propertyId, r.year, r.month, r.category, r.subcategory, r.actual, r.budget);
      }
    }
  });

  runSeed();
  console.log('Database seeded with 5 properties and 2 years of financial data.');
}

module.exports = { seedDatabase };
