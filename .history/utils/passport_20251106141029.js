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
      // verify callback - map the Google profile to a user record (placeholder)
      (accessToken, refreshToken, profile, done) => {
         // In a real app, you'd find or create a user in DB here.
         return done(null, profile)
      }
   )
)

// Minimal serializers (useful if you enable sessions)
passport.serializeUser((user, done) => done(null, user))
passport.deserializeUser((obj, done) => done(null, obj))

module.exports = passport