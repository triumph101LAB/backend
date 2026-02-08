const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Transaction = require('./models/transactionModel');

dotenv.config({ path: './config.env' });

const DB = process.env.MONGODB_URI;
const USER_ID = '691b470a0b496d3da39c58b6';

mongoose.connect(DB).then(() => {
    console.log('DB connection successful!');
    runDebug();
});

async function runDebug() {
    try {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

        console.log(`Querying for user ${USER_ID} from ${start.toISOString()} to ${end.toISOString()}`);

        // 1. Check raw transactions count
        const count = await Transaction.countDocuments({
            user: USER_ID,
            type: 'debit',
            date: { $gte: start, $lt: end }
        });
        console.log(`Found ${count} debit transactions in date range.`);

        // 2. List first 5 transactions to check categories
        const txns = await Transaction.find({
            user: USER_ID,
            type: 'debit',
            date: { $gte: start, $lt: end }
        }).limit(5);
        console.log('Sample transactions:', txns.map(t => ({ id: t._id, category: t.category, amount: t.amount, date: t.date })));

        // 3. Run Aggregation
        const stats = await Transaction.aggregate([
            {
                $match: {
                    user: new mongoose.Types.ObjectId(USER_ID),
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

        console.log('Aggregation Result:', JSON.stringify(stats, null, 2));

    } catch (err) {
        console.error(err);
    } finally {
        mongoose.disconnect();
    }
}
