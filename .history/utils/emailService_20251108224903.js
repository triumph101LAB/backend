const {google} = require('googleapis')

const getGmailClient = (refreshToken) =>{

    const auth = new google.auth.OAuth2(
        process.env.CLIENT_ID,
        process.env.CLIENT_SECRET,
        
    )
}