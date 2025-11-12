const cron = require('node-cron');
const User = require('../models/userModel')

cron.schedule('*/30* * * *', async () =>{
    console.log('Running scheduled email check....');
    try{

        const users = await User.find({googleRefreshToken: { $ne:null}})

        for (const user of users){

            const gmail = getGmailClient(user.googleRefreshToken);

            await checkUserBankAlerts(gmail,user._id)

        }
    }catch(error) {
        console.error('Error during schedules Email job:', error)
    }
})