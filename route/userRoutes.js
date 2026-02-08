const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { checkUserBankAlerts } = require('../services/emailService');
const User = require('../models/userModel');
const catchAsync = require('../utils/catchAsync'); // Assuming you have this utility

// Protect all routes after this middleware
// We assume you have a 'protect' middleware in your authController
router.use(authController.protect); 

// Return current logged-in user
router.get('/me', catchAsync(async (req, res) => {
    const me = await User.findById(req.user.id).select('fName email createdAt');
    const user = {
        id: me?._id,
        name: me?.fName || '',
        email: me?.email || '',
        createdAt: me?.createdAt || null,
    };
    res.status(200).json({ status: 'success', data: { user } });
}));

router.get('/check-my-email', 
    catchAsync(async (req, res, next) => {
        console.log(`Manual email check triggered for user: ${req.user.id}`);

        const currentUser = await User.findById(req.user.id).select('googleRefreshToken createdAt');
        
        if (!currentUser || !currentUser.googleRefreshToken) {
            return res.status(400).json({
                status: 'fail',
                message: 'This user has not connected their Google account.'
            });
        }
        // 2. Call your email service function
        await checkUserBankAlerts(currentUser.googleRefreshToken, req.user.id,currentUser.createdAt);
        // 3. Send a response
        res.status(200).json({
            status: 'success',
            message: 'Email check initiated. Check your server console for logs.'
        });
    })
);

module.exports = router;