const { Router } = require("express")
const router = Router()

const authController = require('../controllers/authController')

router
    .get("/delete")

module.exports = router