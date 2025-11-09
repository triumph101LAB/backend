const passport = require("passport")
const googleStrategy = require("passport-google-oauth")

passport.use(
    new googleStrategy({
       clientID: process.env.CLIENT_ID,
       cleintSecret: process.env.CLIENT_SECRET,
       callbackURL: "/auth/google/redirect" 
    }),
     ()=>{

    })