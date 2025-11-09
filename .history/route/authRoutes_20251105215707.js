const { Router } = require("express")
const router = Router()

const authController = require('../controllers/authController')

router
    .get("/me")
    .patch("")

module.exports = router