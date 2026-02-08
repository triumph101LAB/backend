
// module.exports = app
const express = require("express")
const path = require('path')
const app = express()
const authRoutes = require("./route/authRoutes")
const passport = require("./utils/passport") // Your passport setup

// 1. IMPORT YOUR NEW TRANSACTION ROUTES
const transactionRoutes = require('./route/transactionRoutes'); // You will create this file
// 2. IMPORT A ROUTE FOR USER-SPECIFIC ACTIONS (like the test route)
const userRoutes = require('./route/userRoutes'); // You will create this file

// Trust proxy so x-forwarded-proto (https via ngrok) is honored
app.set('trust proxy', true)

// view engine (no change)
app.set('view engine', 'pug')
app.set('views', path.join(__dirname, 'views'))

// body parsers (no change)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// initialize passport (required for OAuth)
app.use(require('passport').initialize())

// --- WIRE UP YOUR ROUTES ---
app.use("/auth", authRoutes) // Existing

// 3. ADD YOUR NEW API ROUTES
// This creates URLs like /api/v1/transactions/
app.use("/api/v1/transactions", transactionRoutes);
app.use("/api/v1/users", userRoutes); // For the /check-my-email test route
// Budget routes for monthly plans and actuals
const budgetRoutes = require('./route/budgetRoutes');
app.use('/api/v1/budget', budgetRoutes);

// simple page to render the login view (no change)
app.get('/login', (req, res) => {
    res.status(200).render('login')
})

module.exports = app