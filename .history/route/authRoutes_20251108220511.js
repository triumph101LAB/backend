// const { Router } = require("express")
// const router = Router()
// const passport = require("passport")
// const authController = require('../controllers/authController')

// router
//     .post("/signup", authController.signUp)
//     .post("/login", authController.login)
//     .get("/google",authController.googleLogin)
//     .get("/google/redirect",passport.authenticate("google", { session: false }), authController.googleRedirect)
// module.exports = router

const {Router} = require("express");
const router = Router()
const passport = require("passport")
const authController = require("../controllers/authController")

router 
      .post("/signup",authController.signUp)
      .post("/login",authController)
      
router.get("/google",
    passport.authenticate("google",{
        scope:[
            'profile',
            'email',
            'https://www.googleapis.com/auth/gmail.readonly'
        ],
        accessType:'offline',
        prompt:'consent',
    })
);

router.get("google/redirect",
    passport.authenticate("google",{
        session:false,
        failureRedirect:'/login-failed',
    }),
    authController.googleRedirect
);

module.exports = router;