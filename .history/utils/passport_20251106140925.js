const passport = require('passport')
// Use the modern Google OAuth 2.0 strategy. The package exports a `Strategy` class.
const { Strategy: GoogleStrategy } = require('passport-google-oauth20')

passport.use(
    new GoogleStrategy({
       clientID: process.env.CLIENT_ID,
       cleintSecret: process.env.CLIENT_SECRET,
       callbackURL: "/auth/google/redirect" 
    }),
     ()=>{
        console.log("Google has started")
    })