const { Router } = require("express")
const router = Router()
const passpo
const authController = require('../controllers/authController')

router
    .post("/signup", authController.signUp)
    .post("/login", authController.login)
    .get("/google",authController.googleLogin)
    .get("/google/redirect",authController.googleRedirect)
module.exports = router