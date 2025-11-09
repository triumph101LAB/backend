const { Router } = require("express")
const router = Router()

const authController = require('../controllers/authController')

router
    .get("/deleteProfile")

module.exports = router