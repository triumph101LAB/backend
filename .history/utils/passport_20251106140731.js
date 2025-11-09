const passport = require('passport')
// Use the modern Google OAuth 2.0 strategy. The package exports a `Strategy` class.
const { Strategy: GoogleStrategy } = require('passport-google-oauth20')

passport.use(
   new GoogleStrategy(
      {
         clientID: process.env.CLIENT_ID,
         clientSecret: process.env.CLIENT_SECRET,
         callbackURL: '/auth/google/redirect'
      },
      // verify callback - for now just pass the profile through; in production
      // you'd find or create a user record in your DB.
      (accessToken, refreshToken, profile, done) => {
         return done(null, profile)
      }
   )
)

// Minimal serializers. If you don't use sessions you can omit these, but
// having them is harmless and makes Passport session-compatible.
passport.serializeUser((user, done) => {
   done(null, user)
})

passport.deserializeUser((obj, done) => {
   done(null, obj)
})

module.exports = passport