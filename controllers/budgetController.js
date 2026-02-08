const Budget = require('../models/budgetModel');
const Transaction = require('../models/transactionModel');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const { success } = require('../utils/response');

// Helper to format month key YYYY-MM
function monthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  return `${y}-${m}`;
}

// Compute actuals from transactions for the given user/month
async function computeActuals(userId, month) {
  const [y, m] = month.split('-').map((x) => parseInt(x, 10));
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 1);

  const txns = await Transaction.find({
    user: userId,
    createdAt: { $gte: start, $lt: end },
  }).lean();

  console.log(`Budget computeActuals: Found ${txns.length} transactions for user ${userId} in month ${month}`);

  const actuals = {};
  let totalSpent = 0;
  for (const t of txns) {
    const cat = (t.category || 'other').toLowerCase();
    const amt = Number(t.amount) || 0;
    // Treat 'debit' as spending, 'credit' as income
    if (t.type === 'debit') {
      actuals[cat] = (actuals[cat] || 0) + Math.abs(amt);
      totalSpent += Math.abs(amt);
    }
  }
  return { actuals, totalSpent };
}

exports.getCurrent = catchAsync(async (req, res, next) => {
  const month = req.query.month || monthKey();
  const budget = await Budget.findOne({ user: req.user.id, month }).lean();

  const { actuals, totalSpent } = await computeActuals(req.user.id, month);

  // Start with configured budget categories
  const categoriesMap = new Map();
  for (const c of (budget?.categories || [])) {
    const key = String(c.name || 'other').toLowerCase();
    const spent = actuals[key] || 0;
    const item = { name: c.name, amount: c.amount, color: c.color, actual: spent, spent };
    categoriesMap.set(key, item);
  }
  // Add any categories that have spend but no configured budget
  for (const [key, spent] of Object.entries(actuals)) {
    if (!categoriesMap.has(key)) {
      categoriesMap.set(key, { name: key, amount: 0, color: '#e5e7eb', actual: spent, spent });
    }
  }
  const categories = Array.from(categoriesMap.values());
  const response = {
    month,
    totalBudget: budget?.totalBudget || 0,
    categories,
    budgets: categories.map(c => ({ // compatibility list for existing mobile UI
      name: c.name,
      amount: c.amount,
      spent: c.spent,
      color: c.color,
    })),
    totalSpent,
    spent: totalSpent, // alias
    remaining: Math.max((budget?.totalBudget || 0) - totalSpent, 0),
  };

  return success(res, response, 200);
});

exports.upsert = catchAsync(async (req, res, next) => {
  const month = req.body.month || monthKey();
  const update = {
    user: req.user.id,
    month,
    totalBudget: Number(req.body.totalBudget) || 0,
    categories: Array.isArray(req.body.categories)
      ? req.body.categories.map((c) => ({
          name: c.name,
          amount: Number(c.amount) || 0,
          color: c.color,
        }))
      : [],
  };

  // VALIDATION: Each category amount must be <= totalBudget and sum must not exceed totalBudget
  const totalBudgetVal = update.totalBudget;
  const categorySum = update.categories.reduce((a, c) => a + (c.amount || 0), 0);
  const overCategory = update.categories.find(c => c.amount > totalBudgetVal);
  if (overCategory) {
    return next(new AppError(`Category '${overCategory.name}' amount (${overCategory.amount}) exceeds total budget (${totalBudgetVal}).`, 400));
  }
  if (categorySum > totalBudgetVal) {
    return next(new AppError(`Sum of category budgets (${categorySum}) exceeds total budget (${totalBudgetVal}).`, 400));
  }

  const options = { upsert: true, new: true, setDefaultsOnInsert: true };
  const doc = await Budget.findOneAndUpdate(
    { user: req.user.id, month },
    update,
    options
  ).lean();

  const { actuals, totalSpent } = await computeActuals(req.user.id, month);

  const categoriesMap = new Map();
  for (const c of (doc.categories || [])) {
    const key = String(c.name || 'other').toLowerCase();
    const spent = actuals[key] || 0;
    categoriesMap.set(key, { name: c.name, amount: c.amount, color: c.color, actual: spent, spent });
  }
  for (const [key, spent] of Object.entries(actuals)) {
    if (!categoriesMap.has(key)) {
      categoriesMap.set(key, { name: key, amount: 0, color: '#e5e7eb', actual: spent, spent });
    }
  }
  const categories = Array.from(categoriesMap.values());
  const response = {
    month,
    totalBudget: doc.totalBudget,
    categories,
    budgets: categories.map(c => ({
      name: c.name,
      amount: c.amount,
      spent: c.spent,
      color: c.color,
    })),
    totalSpent,
    spent: totalSpent,
    remaining: Math.max(doc.totalBudget - totalSpent, 0),
  };

  return success(res, response, 200);
});
