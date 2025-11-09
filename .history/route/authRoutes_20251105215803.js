const { Router } = require("express")
const router = Router()

const authController = require('../controllers/authController')

router
    .post("/sign")

module.exports = router