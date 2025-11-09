const express = require("express")
const app = express()
const authRoutes = require("./route/authRoutes")

app.use("/api/v1")

module.exports = app