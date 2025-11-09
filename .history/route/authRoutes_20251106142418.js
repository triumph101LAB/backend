const { Router } = require("express")
const router = Router()
const passport = require("passport")
const authController = require('../controllers/authController')

router
    .post("/signup", authController.signUp)
    .post("/login", authController.login)
    .get("/google",authController.googleLogin)
    .get("/google/redirect",passport.authenticate("google"), authController.googleRedirect)
module.exports = router