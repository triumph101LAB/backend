
const { Router } = require("express");
const router = Router();
const passport = require("passport");
const authController = require("../controllers/authController");

router
router.post("/google-mobile", authController.googleMobileLogin);
// Start Google OAuth. Preserve a dynamic redirect_uri via the OAuth "state" param
router.get("/google", (req, res, next) => {
  const state = req.query.redirect_uri ? encodeURIComponent(String(req.query.redirect_uri)) : undefined;
  return passport.authenticate("google", {
    scope: ["profile", "email", "https://www.googleapis.com/auth/gmail.readonly"],
    accessType: "offline",
    prompt: "consent",
    state,
  })(req, res, next);
});

router.get(
  "/google/redirect",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/login-failed",
  }),
  authController.googleRedirect
);

module.exports = router;