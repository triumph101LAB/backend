const {google} = require('googleapis')

const getGmailClient = (refreshToken) =>{

    const auth = new google.auth.OAuth2(
        process.env.CLIENT_ID,
        process.env.CLIENT_SECRET,
        "http://localhost:3000/auth/google/redirect",

    );
    auth.setCredentials({refresh_token:refreshToken});

    return google.gmail({version:'v1',auth})
}