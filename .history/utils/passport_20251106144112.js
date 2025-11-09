const passport = require('passport')
const User = require("../models/userModel")
// Use the modern Google OAuth 2.0 strategy. The package exports a `Strategy` class.
const { Strategy: GoogleStrategy } = require('passport-google-oauth20')

passport.use(
   new GoogleStrategy(
      {
         clientID: process.env.CLIENT_ID,
         clientSecret: process.env.CLIENT_SECRET,
         callbackURL: '/auth/google/redirect'
      }, (accessToken,refreshToken,profile,done) => {
            console.log(profile)
            new User({
                fName:profile.name.familyName,
                email:profile.email,
                password:undefined,
                confirmPassword:undefined
            }).save().then(()=>{
                console
            })
      }))