const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const User = require("../models/userModel")
const jwt = require("jsonwebtoken")
const passport = require("passport");
const bcrypt = require('bcryptjs')
const google = require("googleapis")
const signToken = id => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
})
}

const createSendToken = (user, statusCode, res) => {
    const token = user._doc.token || signToken(user._id)

    //remove the password from the output
    user.password = undefined;

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user
        }
    })
}



exports.googleLogin = passport.authenticate("google",{
    scope:["profile", "email"]
})

exports.googleRedirect = (req,res,next)=>{
    if (!req.user) return next(new AppError('Authentication failed', 401));

    const token = req.user._doc.token || signToken(req.user._id);

    // Prefer a redirect from OAuth state (web) or fallback to native scheme
    const fromState = req.query.state ? decodeURIComponent(String(req.query.state)) : null;
    const base = fromState || 'expensetracker://login-success';
    const redirectUrl = `${base}${base.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;

    // Redirect the browser back to the app/web origin
    res.redirect(redirectUrl);
}

// ... (rest of the file) ...

// export helpers so other modules (e.g. passport.js) can sign tokens
exports.signToken = signToken
exports.createSendToken = createSendToken

// Protect middleware: verifies JWT and attaches user to req.user
exports.protect = catchAsync(async (req, res, next) => {
    let token;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
    }
    if (!token) {
        return next(new AppError('You are not logged in. Please provide a token.', 401));
    }

    // verify token
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        return next(new AppError('Invalid or expired token', 401));
    }

    // find user
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
        return next(new AppError('The user belonging to this token no longer exists.', 401));
    }

    // attach and continue
    req.user = currentUser;
    next();
});

exports.googleMobileLogin = catchAsync(async (req, res, next) => {
    const { code } = req.body;

    if (!code) {
        return next(new AppError('Authorization code is missing.', 400));
    }

    // 1. Create an OAuth2 client
    // IMPORTANT: When exchanging a code from a mobile app, the redirect URI must be 'postmessage'
    const oauth2Client = new google.auth.OAuth2(
        process.env.CLIENT_ID,
        process.env.CLIENT_SECRET,
        'postmessage' 
    );

    // 2. Exchange the code for tokens (access_token, refresh_token, id_token)
    const { tokens } = await oauth2Client.getToken(code);
    
    // 3. Verify the ID token to get user details
    const ticket = await oauth2Client.verifyIdToken({
        idToken: tokens.id_token,
        audience: process.env.CLIENT_ID
    });
    const payload = ticket.getPayload();
    
    // 4. Check if user exists
    const email = payload.email;
    let user = await User.findOne({ email });

    if (user) {
        // --- UPDATE EXISTING USER ---
        // Critical: Update the Refresh Token if Google sent a new one
        if (tokens.refresh_token) {
            user.googleRefreshToken = tokens.refresh_token;
            await user.save({ validateBeforeSave: false });
        }
    } else {
        // --- CREATE NEW USER ---
        const randomPassword = require('crypto').randomBytes(16).toString('hex');
        user = await User.create({
            fName: payload.given_name || 'User',
            email: email,
            password: randomPassword,
            confirmPassword: randomPassword,
            googleRefreshToken: tokens.refresh_token // Save the refresh token!
        });
    }

    // 5. Log the user in (send JWT)
    createSendToken(user, 200, res);
});