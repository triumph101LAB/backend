const Transaction = require('../models/transactionModel');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const { success } = require('../utils/response');

exports.getAllTransactions = catchAsync(async (req, res, next) => {
    const transactions = await Transaction.find({ user: req.user.id }).sort('-date'); // Sort by newest first
    return success(res, { results: transactions.length, transactions });
});
exports.getDashboardStats = catchAsync(async (req, res, next) => {
    // Compute for the current calendar month to align with Budget
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const stats = await Transaction.aggregate([
        {
            $match: {
                user: req.user._id,
                type: 'debit', // Only count spending
                date: { $gte: start, $lt: end }
            }
        },
        {
            $group: {
                _id: '$category', // Group by category
                totalSpending: { $sum: '$amount' }
            }
        },
        {
            $project: {
                _id: 0,
                category: '$_id',
                totalSpending: '$totalSpending'
            }
        }
    ]);

    const totalSpent = stats.reduce((acc, curr) => acc + curr.totalSpending, 0);

    // Pull monthly budget from Budget model if available
    const Budget = require('../models/budgetModel');
    const month = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
    const budgetDoc = await Budget.findOne({ user: req.user._id, month }).lean();
    const userBudget = budgetDoc?.totalBudget || req.user.monthlyBudget || 100000; // fallback

    const spendingPercentage = userBudget > 0 ? (totalSpent / userBudget) * 100 : 0;
    let spendingGrade = 'A+';
    if (spendingPercentage > 50) spendingGrade = 'B';
    if (spendingPercentage > 75) spendingGrade = 'C';
    if (spendingPercentage > 90) spendingGrade = 'D';
    if (spendingPercentage > 100) spendingGrade = 'F';

    const categories = stats.map(s => ({
        name: s.category,
        amount: s.totalSpending,
    }));

    return success(res, {
        totalSpentLast30Days: totalSpent,
        spendingGrade,
        grade: spendingGrade,
        totalSpent,
        spent: totalSpent,
        totalBudget: userBudget,
        categories,
        pieChartData: stats,
    });
});
exports.getAllTimeStats = catchAsync(async (req, res, next) => {
    const stats = await Transaction.aggregate([
        {
            $match: {
                user: req.user._id,
                type: 'debit'
            }
        },
        {
            $group: {
                _id: '$category',
                totalSpending: { $sum: '$amount' }
            }
        },
        {
            $project: {
                _id: 0,
                category: '$_id',
                totalSpending: '$totalSpending'
            }
        }
    ]);

    const categories = stats.map(s => ({
        name: (s.category || 'Other').trim(), // Ensure clean name
        amount: s.totalSpending,
    }));

    return success(res, {
        categories,
        pieChartData: stats
    });
});