
const cron = require('node-cron');
const User = require('../models/userModel');
const { checkUserBankAlerts } = require('./emailService'); 

exports.startCronJobs = () => {
    
    // Poll every 5 minutes for quicker ingestion
 cron.schedule('*/1 * * * *', async () => { 
        console.log('--- Running scheduled bank alert check (Every 5 mins) ---');
        
       try {
            // 1. MODIFICATION: Add 'createdAt' to the .select()
            const users = await User.find({ googleRefreshToken: { $ne: null } })
                                  .select('_id googleRefreshToken createdAt'); 

            if (users.length === 0) {
                console.log('No users connected for email checking.');
                return;
            }

            console.log(`Checking emails for ${users.length} connected users.`);

            for (const user of users) {
                // 2. MODIFICATION: Pass 'user.createdAt' as a new argument
                await checkUserBankAlerts(user.googleRefreshToken, user._id, user.createdAt); 
            }

            console.log('--- Bank alert check complete ---');

        } catch (error) {
            console.error('CRON JOB FAILED:', error.message);
        }
    });

    console.log('Scheduled email checker job started successfully.');
};