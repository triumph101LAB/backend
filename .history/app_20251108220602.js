const express = require("express");
const path = require("path");
const app = express();
const authRoutes = require("./route/authRoutes");

// Passport: require the library and load your passport config
const passport = require("passport");
require("./utils/passport"); // this file should configure passport.use(...)

// view engine
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));

// body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// initialize passport (required to use authentication strategies)
app.use(passport.initialize());

// routes
app.use("/auth", authRoutes);

// simple page to render the login view (uses the templates in /views)
app.get("/login", (req, res) => {
  // render views/login.pug
  res.status(200).render("login");
});

module.exports = app;