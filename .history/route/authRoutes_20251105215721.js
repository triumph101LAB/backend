const { Router } = require("express")
const router = Router()

const authController = require('../controllers/authController')

router
    .route("/me")
    .get("/me")
    .patch("/me")

module.exports = router