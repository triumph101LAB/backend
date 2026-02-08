
const passport = require('passport');
const User = require("../models/userModel");
const AppError = require('./appError'); // Assuming this path is correct
const crypto = require('crypto');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { signToken } = require('../controllers/authController');

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.CLIENT_ID,
            clientSecret: process.env.CLIENT_SECRET,
            callbackURL: '/auth/google/redirect'
        }, 
        async (accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails?.[0]?.value;
                if (!email) return done(new Error('No email in Google profile'), null);

                let user = await User.findOne({ email });

                if (user) {
                    // --- THIS IS THE FIX ---
                    // User already exists, so UPDATE their refresh token
                    user.googleRefreshToken = refreshToken;
                    // We save *without* validation, as we don't have the password fields
                    await user.save({ validateBeforeSave: false }); 
                    // --- END OF FIX ---
                
                } else {
                    // --- NEW USER ---
                    // User does not exist, create them
                    const randomPassword = crypto.randomBytes(16).toString('hex');
                    user = await User.create({
                        fName: profile.name?.familyName,
                        email,
                        password: randomPassword,
                        confirmPassword: randomPassword,
                        googleRefreshToken: refreshToken // <-- Save token for new user
                    });
                }

                // --- ATTACH JWT FOR THE REDIRECT HANDLER ---
                // This code runs for *both* new and existing users
                try {
                    const token = signToken(user._id);
                    user._doc = user._doc || {};
                    user._doc.token = token; // Attach token for googleRedirect controller
                } catch (e) {
                    console.error('Failed to sign token for google user', e);
                }

                return done(null, user);

            } catch (err) {
                console.error('Google auth error:', err);
                return done(err, null);
            }
        }
    )
);