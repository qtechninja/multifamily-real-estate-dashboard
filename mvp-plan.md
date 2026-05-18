# MVP Plan: Multifamily Real Estate Dashboard

## Description
Interactive portfolio dashboard with portfolio-level KPIs, asset-level T-12 financials, and revenue/expense/NOI vs budget comparisons using sample multifamily data.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS + Recharts
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Portfolio summary page — property table with address, manager, purchase price, and aggregate KPIs (total NOI, revenue, expense variance)
2. Asset detail page — property-level T-12 P&L with monthly actuals trend line and period selector
3. Revenue vs Budget comparison — grouped bar charts for Rental Income and Other Income vs budget by month
4. Expense drill-down — stacked category breakdown (G&A, R&M, Admin, Utilities) vs budget with variance callouts
5. Property filter — global selector to switch between portfolio view and individual asset views

## Pages
- Portfolio Summary
- Asset Detail
- Budget vs Actual

## API Endpoints
- GET /api/portfolio/kpis
- GET /api/properties
- GET /api/properties/:id/financials
- GET /api/financials?propertyId=&year=&month=

## Data Models
### Property
Fields: id, name, address, propertyManager, purchasePrice, units, yearBuilt

### FinancialRecord
Fields: id, propertyId, year, month, category, subcategory, actual, budget, createdAt
