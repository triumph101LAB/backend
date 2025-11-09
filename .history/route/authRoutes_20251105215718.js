const { Router } = require("express")
const router = Router()

const authController = require('../controllers/authController')

router
    .route
    .get("/me")
    .patch("/me")

module.exports = router