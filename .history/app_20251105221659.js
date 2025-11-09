const express = require("express")
const app = express()
const authRoutes = require("./route/authRoutes")

app.use(express.json())
app.use("/api/v1/auth", authRoutes)

module.exports = app