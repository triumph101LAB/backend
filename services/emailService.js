
const {google} = require('googleapis');
const User = require('../models/userModel');
const { parseBankEmail } = require('./parseBankEmail');
const Transaction = require('../models/transactionModel'); 

const getGmailClient = (refreshToken) =>{
    const auth = new google.auth.OAuth2(
        process.env.CLIENT_ID,
        process.env.CLIENT_SECRET,
        "http://localhost:3000/auth/google/redirect",
    );
    auth.setCredentials({refresh_token: refreshToken});
    auth.on('tokens', async (tokens) => { /* ... */ });
    return google.gmail({version:'v1', auth});
};

// ... (BANK_SENDERS and decodeBase64Url are correct) ...
const BANK_SENDERS = [
    'GeNs@gtbank.com', 
    'no-reply@moniepoint.com',
    // 'ebusiness@fcmb.com',
    // 'FirstAlert@firstbanknigeria.com',
    // 'no-reply@alat.ng' // you can add others
];
const decodeBase64Url = (base64Url) => { /* ... */ };


/**
 * Main function to check and parse bank alerts for a single user.
 */
exports.checkUserBankAlerts = async (refreshToken, userId,createdAt) => {
    const gmail = getGmailClient(refreshToken);
    const userEmail = 'me'; 

    // Strictly start from the day the user joined (from DB)
    const createdDate = new Date(createdAt || Date.now());
    const now = new Date();
    const base = createdDate > now ? now : createdDate;
    const year = base.getFullYear();
    const month = (base.getMonth() + 1).toString().padStart(2, '0');
    const day = base.getDate().toString().padStart(2, '0');
    const dateQuery = `after:${year}/${month}/${day}`; // Gmail 'after' uses local day boundary

    // Domain-based sender filter
    const domainQuery = BANK_SENDERS.map(d => `from:(${d})`).join(' OR ');
    const primaryQuery = `${domainQuery} ${dateQuery}`;
    // Apply the same start-date guard to fallback as well to avoid older messages
    const fallbackQuery = `${domainQuery} ${dateQuery}`;

 

    try {
        // Try primary (unread) then fallback (last 14d any)
        let res = await gmail.users.messages.list({
            userId: userEmail,
            q: primaryQuery,
            maxResults: 20
        });
        let messages = res.data.messages || [];
        if (!messages.length) {
            console.log(`No unread alerts with primary query; trying fallback for user ${userId}.`);
            res = await gmail.users.messages.list({
                userId: userEmail,
                q: fallbackQuery,
                maxResults: 20
            });
            messages = res.data.messages || [];
        }
        console.log(`Found ${messages.length} bank alert candidates for user ${userId}.`);

        for (const message of messages) {
            const fullMessage = await gmail.users.messages.get({
                userId: userEmail,
                id: message.id,
                format: 'full'
            });
            
            const sender = fullMessage.data.payload.headers.find(h => h.name === 'From')?.value || '';
            const emailBody = extractPlainTextBody(fullMessage.data);
            const transactionData = await parseBankEmail(sender, emailBody);
            
            if (transactionData) {
                let savedOrDuplicate = false;
                try {
                    const numericAmount = parseFloat(String(transactionData.amount).replace(/,/g, ''));
                    const sourceMessageId = message.id;
                    const internalDateMs = Number(fullMessage.data.internalDate || 0);
                    const emailDate = internalDateMs ? new Date(internalDateMs) : new Date();

                    
                    if (emailDate < createdDate) {
                        console.log(`Skipping message ${message.id} older than user join date`);
                        continue;
                    }

                    // Skip if we already saved this message for this user
                    const exists = await Transaction.exists({ user: userId, sourceMessageId });
                    if (!exists) {
                        await Transaction.create({
                            user: userId,
                            bank: transactionData.bank,
                            type: transactionData.type,
                            amount: numericAmount,
                            merchant: transactionData.merchant,
                            category: transactionData.category,
                            date: emailDate,
                            sourceMessageId // To avoid repetitions of emails
                        });
                        console.log(`SUCCESS: Parsed and saved ${transactionData.bank} - ${transactionData.amount}`);
                    } else {
                        console.log(`Duplicate skipped for user ${userId} message ${sourceMessageId}`);
                    }
                    savedOrDuplicate = true;
                } catch (dbError) {
                    if (dbError && dbError.code === 11000) {
                        console.log(`Duplicate transaction ignored for message ${message.id}`);
                        savedOrDuplicate = true;
                    } else {
                        console.error(`Database error while saving transaction:`, dbError.message);
                    }
                }

                // Try to mark as read, but don't fail if scopes are insufficient
                if (savedOrDuplicate) {
                    try {
                        await gmail.users.messages.modify({
                            userId: userEmail,
                            id: message.id,
                            requestBody: { removeLabelIds: ['UNREAD'] }
                        });
                    } catch (modErr) {
                        if (modErr?.code === 403 || /insufficient authentication scopes/i.test(modErr?.message || '')) {
                            console.warn(`Gmail scope insufficient to mark message ${message.id} as read; continuing.`);
                        } else {
                            console.warn(`Failed to mark message ${message.id} as read:`, modErr.message);
                        }
                    }
                }
            } else {
                console.log(`Message from ${sender} was checked but didn't match parser rules.`);
            }
        }
    } catch (error) {
        // The error was happening here, on the *first* call.
        console.error(`Error checking email for user ${userId}:`, error.message);
    }
};
function extractPlainTextBody(messageData) {
    const payload = messageData.payload;
    let bodyData = null; 

    const findHtmlPart = (parts) => {
        if (!parts) return null;
        for (const part of parts) {
            if (part.mimeType === 'text/html' && part.body && part.body.data) {
                return part.body.data; 
            }
            if (part.parts) {
                const found = findHtmlPart(part.parts);
                if (found) return found;
            }
        }
        return null;
    };

    const findTextPart = (parts) => {
        if (!parts) return null;
        for (const part of parts) {
            if (part.mimeType === 'text/plain' && part.body && part.body.data) {
                return part.body.data;
            }
            if (part.parts) {
                const found = findTextPart(part.parts);
                if (found) return found;
            }
        }
        return null;
    };
    // 1. Prioritize HTML
    if (payload.mimeType === 'text/html' && payload.body && payload.body.data) {
        bodyData = payload.body.data;
    } 
    else if (payload.parts) {
        bodyData = findHtmlPart(payload.parts);
    }
    // 2. Fallback to Plain Text
    if (!bodyData) {
        if (payload.mimeType === 'text/plain' && payload.body && payload.body.data) {
            bodyData = payload.body.data;
        } else if (payload.parts) {
            bodyData = findTextPart(payload.parts);
        }
    }
    // 3. Decode and Clean
    if (bodyData) {
        let base64 = bodyData.replace(/-/g, '+').replace(/_/g, '/');
        const decoded = Buffer.from(base64, 'base64').toString('utf8');
        return decoded
            .replace(/<[^>]*>?/gm, ' ') 
            .replace(/&nbsp;/g, ' ')      
            .replace(/\s+/g, ' ');       
        // --- END OF FIX ---
    }
    return ""; 
}
