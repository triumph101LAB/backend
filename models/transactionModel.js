const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    // 1. Link to the User
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // This links it to your 'User' model
        required: [true, 'A transaction must belong to a user.']
    },
    // 2. Data from your parser
    bank: {
        type: String,
        required: [true, 'Transaction must have a bank name.']
    },
    type: {
        type: String,
        enum: ['debit', 'credit'], // Ensures only these two values are allowed
        required: [true, 'Transaction must have a type (debit/credit).']
    },
    amount: {
        type: Number, // Storing as a Number is crucial for calculations
        required: [true, 'Transaction must have an amount.']
    },
    // 3. Optional/Default fields
    merchant: {
        type: String, // Your parser can be upgraded to find this
        default: 'Unknown'
    },
    category: {
        type: String,
        default: 'other' // User can change this in the app
    },
    date: {
        type: Date,
        default: Date.now // We can get this from the email header later
    },
    // Unique source identifier to prevent duplicates
    sourceMessageId: {
        type: String,
        index: true
    }
}, {
    timestamps: true // Automatically adds createdAt and updatedAt
});

// Ensure we don't store the same email twice for the same user
transactionSchema.index({ user: 1, sourceMessageId: 1 }, { unique: true, sparse: true });

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;