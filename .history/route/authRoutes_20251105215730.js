const { Router } = require("express")
const router = Router()

const authController = require('../controllers/authController')

router
    .route("/me")
    .get(authController)
    .patch(authController)

module.exports = router