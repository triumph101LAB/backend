const express = require("express")
const app = express()
const authRoutes = require("./route/authRoutes")

app.use("/api/")

module.exports = app