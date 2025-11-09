const passport = require('passport')
const User = require("../models/userModel")
const AppError = require('./appError/')
const crypto = require('crypto')
// Use the modern Google OAuth 2.0 strategy. The package exports a `Strategy` class.
const { Strategy: GoogleStrategy } = require('passport-google-oauth20')

passport.use(
   new GoogleStrategy(
      {
         clientID: process.env.CLIENT_ID,
         clientSecret: process.env.CLIENT_SECRET,
         callbackURL: '/auth/google/redirect'
      }, async (accessToken, refreshToken, profile, done) => {
         try {
            const email = profile.emails?.[0]?.value
            if(!email) return done(new Error('No email in Google profile'), null)

            // try to find existing user
            let user = await User.findOne({ email })
            if (user) return done(null, user)

            // create a new user (generate a random password so your schema validates)
            const randomPassword = crypto.randomBytes(16).toString('hex')
            user = await User.create({
               fName: profile.name?.givenName || profile.displayName,
               email,
               password: randomPassword,
               confirmPassword: randomPassword
            })

            return done(null, user)
         } catch (err) {
            console.error('Google auth error:', err)
            return done(err, null)
         }
      }))