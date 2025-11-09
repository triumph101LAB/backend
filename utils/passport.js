const passport = require('passport')
const User = require("../models/userModel")
const AppError = require('./appError')
const crypto = require('crypto')
// Use the modern Google OAuth 2.0 strategy. The package exports a `Strategy` class.
const { Strategy: GoogleStrategy } = require('passport-google-oauth20')
// import token helper from auth controller (exported there)
const { signToken } = require('../controllers/authController')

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

            const randomPassword = crypto.randomBytes(16).toString('hex')
            user = await User.create({
               fName: profile.name?.familyName,
               email,
               password: randomPassword,
               confirmPassword: randomPassword
            })

                  // create a jwt for the newly created user and attach it to the object
                  try{
                     const token = signToken(user._id)
                     // attach token so the redirect handler can use it (or createSendToken will sign again)
                     user._doc = user._doc || {}
                     user._doc.token = token
                  } catch (e) {
                     // token creation failed; continue without token
                     console.error('Failed to sign token for google user', e)
                  }

                  return done(null, user)
         } catch (err) {
            console.error('Google auth error:', err)
            return done(err, null)
         }
      }))