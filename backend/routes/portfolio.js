const express = require('express');
const router = express.Router();
const { getAllWithFinancials } = require('../models/property');

router.get('/kpis', (req, res) => {
  try {
    const db = req.app.locals.db;
    const year = parseInt(req.query.year) || 2024;

    const properties = getAllWithFinancials(db, year);

    let totalRevActual = 0, totalRevBudget = 0;
    let totalExpActual = 0, totalExpBudget = 0;
    let totalUnits = 0, totalValue = 0;

    const propertyKPIs = properties.map(p => {
      const actualRevenue = p.actualRevenue || 0;
      const budgetRevenue = p.budgetRevenue || 0;
      const actualExpenses = p.actualExpenses || 0;
      const budgetExpenses = p.budgetExpenses || 0;
      const actualNOI = actualRevenue - actualExpenses;
      const budgetNOI = budgetRevenue - budgetExpenses;
      const capRate = p.purchasePrice > 0 ? (actualNOI / p.purchasePrice) * 100 : 0;

      totalRevActual += actualRevenue;
      totalRevBudget += budgetRevenue;
      totalExpActual += actualExpenses;
      totalExpBudget += budgetExpenses;
      totalUnits += p.units;
      totalValue += p.purchasePrice;

      return {
        id: p.id,
        name: p.name,
        address: p.address,
        propertyManager: p.propertyManager,
        purchasePrice: p.purchasePrice,
        units: p.units,
        yearBuilt: p.yearBuilt,
        revenue: { actual: actualRevenue, budget: budgetRevenue, variance: actualRevenue - budgetRevenue },
        expenses: { actual: actualExpenses, budget: budgetExpenses, variance: budgetExpenses - actualExpenses },
        noi: { actual: actualNOI, budget: budgetNOI, variance: actualNOI - budgetNOI },
        capRate: Math.round(capRate * 10) / 10,
        noiPerUnit: p.units > 0 ? Math.round(actualNOI / p.units) : 0,
      };
    });

    const portfolioNOIActual = totalRevActual - totalExpActual;
    const portfolioNOIBudget = totalRevBudget - totalExpBudget;
    const avgCapRate = totalValue > 0 ? (portfolioNOIActual / totalValue) * 100 : 0;

    res.json({
      data: {
        year,
        propertyCount: properties.length,
        totalUnits,
        totalPortfolioValue: totalValue,
        revenue: { actual: totalRevActual, budget: totalRevBudget, variance: totalRevActual - totalRevBudget },
        expenses: { actual: totalExpActual, budget: totalExpBudget, variance: totalExpBudget - totalExpActual },
        noi: { actual: portfolioNOIActual, budget: portfolioNOIBudget, variance: portfolioNOIActual - portfolioNOIBudget },
        averageCapRate: Math.round(avgCapRate * 10) / 10,
        properties: propertyKPIs,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load portfolio KPIs' });
  }
});

module.exports = router;
