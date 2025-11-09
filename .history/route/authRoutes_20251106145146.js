const { Router } = require("express")
const router = Router()
const passport = require("passport")
const authController = require('../controllers/authController')

router
    .post("/signup", authController.signUp)
    .post("/login", authController.login)
    .get("/google",authController.googleLogin)
    // disable session for JWT-based flow (we issue a token instead of using express sessions)
    .get("/google/redirect",passport.authenticate("google", { session: false }), authController.googleRedirect)
module.exports = router