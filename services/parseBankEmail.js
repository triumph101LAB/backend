const {GoogleGenerativeAI} = require("@google/generative-ai")
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({model:"gemini-2.5-flash" })

// async function parseWithAI(emailBody, sender) {
//     // 1. The Prompt: Teach the AI exactly what to do
//     const prompt = `
//     You are a banking transaction parser. I will provide an email body from a bank.
//     Extract the following details into a standard JSON format:
//     - "type": "debit" or "credit"
//     - "amount": The number (no commas, no currency symbols)
//     - "bank": The name of the bank (infer from sender: "${sender}" or body)
//     - "merchant": The name of the person/store/entity involved.
//     - "category": Categorize this based on the merchant (e.g., "Food", "Transport", "Bills", "Transfer", "Other").

//     If this email is NOT a transaction alert (e.g., an ad, OTP, or newsletter), return null.
    
//     Return ONLY the raw JSON object. No markdown, no backticks.
    
//     Email Body:
//     "${emailBody.substring(0, 1000)}" // Limit length to save tokens
//     `;

//     try {
//         // 2. Generate Content
//         const result = await model.generateContent(prompt);
//         const response = await result.response;
//         const text = response.text();

//         // 3. Clean and Parse JSON
//         // Sometimes AI adds markdown like ```json ... ```, so we clean it
//         const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        
//         if (cleanText === "null") return null;

//         const data = JSON.parse(cleanText);
        
//         // Ensure amount is a number
//         if (data && data.amount) {
//             data.amount = parseFloat(data.amount);
//         }

//         return data;

//     } catch (error) {
//         console.error("AI Parsing Error:", error);
//         return null; // Fail gracefully
//     }
// }
function cleanMerchant(raw) {
    if (!raw) return 'Unknown';
    let s = String(raw).replace(/\s+/g, ' ').trim();
    // If there's an explicit "Amount" marker, take the text before it
    const amtIdx = s.search(/Amount\s*:/i);
    if (amtIdx > 0) s = s.slice(0, amtIdx).trim();
    // If there's an explicit Description marker, keep only the value after it
    const descMatch = s.match(/Description\s*:\s*(.*)$/i);
    if (descMatch) s = descMatch[1].trim();
    // Robust handling of hyphen-delimited chains (GTWORLD / OPAY patterns)
    if (s.includes('-')) {
        const rawParts = s.split(/-+/).map(p => p.trim()).filter(Boolean);
        const noise = new Set(['OPAY','TRANSFER','PAYMENT','TO','VIA GTWORLD','DATA','AIRTIME']); // DATA/AIRTIME kept for fallback
        // Candidate parts with letters
        let candidates = rawParts.filter(p => /[A-Za-z]/.test(p));
        // Prefer multi-word person-like name (e.g., TRIUMPH IFEATU ODILI)
        const person = candidates.find(p => /\b([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/.test(p));
        if (person) {
            s = person.trim();
        } else {
            // Remove pure noise tokens except keep DATA/AIRTIME for potential merchant
            candidates = candidates.filter(p => !noise.has(p.toUpperCase()) || /^(DATA|AIRTIME)$/i.test(p));
            // If last candidate is short uppercase code (DATA/AIRTIME) use it
            const last = candidates[candidates.length - 1];
            if (last && /^(DATA|AIRTIME)$/i.test(last)) {
                s = last.trim();
            } else {
                // Otherwise choose last non-numeric candidate with most words or fallback to last
                const multiWord = [...candidates].reverse().find(p => p.split(/\s+/).length >= 2 && !/^\d+$/.test(p));
                s = multiWord ? multiWord.trim() : (candidates[candidates.length - 1] || s).trim();
            }
        }
    }
    // Common prefixes we don't want as merchant names
    s = s.replace(/^(FEE\s+TO\s+|TO\s+|FEE\s+|TRANSFER\s+TO\s+|PAYMENT\s+TO\s+|POS\s+|VIA\s+GTWORLD\s+)/i, '');
    // If OPAY precedes a name, strip OPAY
    s = s.replace(/^OPAY\s+/i, '').trim();
    // Remove long numeric tokens / references
    s = s.split(' ').filter(tok => /[A-Za-z]/.test(tok) && !/^\d{6,}$/.test(tok)).join(' ');
    // Final trim and collapse
    s = s.replace(/\s{2,}/g, ' ').trim();
    // Reasonable cap
    if (s.length > 80) s = s.slice(0, 80);
    console.log(s)
    return s || 'Unknown';
}

function categorize(text) {
    const src = (text || '').toLowerCase();
    const buildWordPattern = (kw) => {
        const parts = kw.trim().split(/\s+/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        return new RegExp(`\\b${parts.join('\\s+')}\\b`, 'i');
    };
    const groups = [
        { name: 'Bills', keys: ['airtime', 'data', 'bundle', 'mtn', 'glo', '9mobile', 'airtel'] },
        { name: 'Transfers', keys: ['transfer', 'wallet', 'pos', 'atm'] },
        { name: 'Food', keys: ['food', 'meal', 'eat', 'eatery', 'restaurant', 'fast food', 'kfc', 'chicken republic', 'mr biggs', "domino's", 'pizza', 'kilimanjaro', 'shawarma', 'suya', 'supermarket', 'grocer', 'mart'] },
        { name: 'Transport', keys: ['transport', 'uber', 'bolt', 'bus', 'fuel', 'diesel', 'petrol'] },
        { name: 'Shopping', keys: ['shopping', 'market', 'mall', 'store', 'boutique', 'shop'] },
        { name: 'Utilities', keys: ['electric', 'power', 'ikeja', 'ekedc', 'phcn', 'water', 'waste'] },
        { name: 'Education', keys: ['book', 'education', 'school', 'tuition', 'exam', 'lesson'] },
        { name: 'Entertainment', keys: ['game', 'ticket', 'cinema', 'netflix', 'showmax', 'spotify'] },
        { name: 'Health', keys: ['hospital', 'pharmacy', 'clinic', 'drug', 'health', 'dental'] }
    ];
    for (const g of groups) {
        for (const kw of g.keys) {
            const re = buildWordPattern(kw);
            if (re.test(src)) return g.name;
        }
    }
    
    return 'other';
}

// Extracts a short reason near the Fee/Charges label (users often type reasons 
function extractFeeReason(body) {
    if (!body) return '';
    const feeLabel = /(?:transfer\s*)?fee|charges?/i;
    const idx = body.search(new RegExp(`${feeLabel.source}\s*[:\-]`, 'i'));
    if (idx === -1) return '';
    const windowStart = Math.max(0, idx - 160);
    const windowText = body.slice(windowStart, idx);
    // Use the segment after the last hyphen or newline as the probable reason
    const lastSplit = windowText.split(/[-\n\r]/).pop() || '';
    let reason = lastSplit.replace(/(amount|credit amount|debit amount|value date|description|remarks?|narration)\s*[:\-].*$/i, '').trim();
    // Remove obvious numeric/currency noise
    reason = reason.replace(/ngn|naira|\d[\d,]*\.?\d{0,2}/gi, '').trim();
    // Keep only if it has letters and reasonable length
    if (/[a-z]/i.test(reason) && reason.length >= 3) {
        return reason.slice(-120).trim();
    }
    return '';
}



 function parseGtbank(body) {

    let transactionType = null;
    let amount = null;
    let merchant = "Unknown";
    let category = null; // <-- Start category as null

    // 1. Determine Transaction Type (support multiple GTB formats)
    const typeMatch = body.match(/a\s+(CREDIT|DEBIT)\s+transaction occurred/i) || body.match(/Transaction\s*Type\s*:\s*(CREDIT|DEBIT)/i);
    if (typeMatch) {
        transactionType = typeMatch[1].toLowerCase();
    } else {
        // Infer from presence of labeled amounts
        if (/Debit\s*Amount\s*:/i.test(body)) transactionType = 'debit';
        else if (/Credit\s*Amount\s*:/i.test(body)) transactionType = 'credit';
    }

    // 2. Extract Amount (support Credit/ Debit Amount labels)
    let amountMatch = body.match(/(?:Credit|Debit)\s*Amount\s*:\s*(?:NGN|Naira)?\s*([\d,]+(?:\.\d{2})?)/i);
    if (!amountMatch) amountMatch = body.match(/Amount\s*:\s*(?:NGN|Naira)?\s*([\d,]+\.?\d{0,2})/i);
    if (amountMatch) {
        amount = amountMatch[1];
    }

    // 3. Extract merchant/description – try multiple strategies
    const descMatch = body.match(/Description\s*:\s*(.*)/i);
    const descriptionText = descMatch ? String(descMatch[1]).trim() : '';
    if (descriptionText) {
        merchant = cleanMerchant(descriptionText);
    } else {
        // Fallback: Use text around patterns like "FEE TO OPAY - <merchant> Amount:"
        const m1 = body.match(/-\s*([^\n]*?)\s*Amount\s*:/i); // after last hyphen before Amount
        if (m1) {
            merchant = cleanMerchant(m1[1]);
        } else {
            // Another fallback: last line that looks human-readable
            const snippet = body.replace(/\r?\n/g, ' ').slice(0, 400);
            merchant = cleanMerchant(snippet);
        }
    }
    // 4. Extract Remark which often carries category hints (support : or - and stop at next label)
    const remarkBoundary = /(Document\s*Number|Value\s*Date|Available\s*Balance|Current\s*Balance|Account\s*Number|Time\s*of\s*Transaction)\s*[:\-]/i;
    let remarkText = '';
    let remarkRaw = null;
    // Try various remark spellings and separators
    const remarkRegexes = [
        /Remarks?\s*[:\-]\s*([\s\S]*?)$/i,
        /Narration\s*[:\-]\s*([\s\S]*?)$/i
    ];
    for (const rx of remarkRegexes) {
        const m = body.match(rx);
        if (m) {
            remarkRaw = m[1].trim();
            break;
        }
     }
    if (remarkRaw) {
        const boundary = remarkRaw.search(remarkBoundary);
        remarkText = boundary >= 0 ? remarkRaw.slice(0, boundary).trim() : remarkRaw;
    }

    // 5. Determine category with priority: Bills keywords -> Description -> Fee-adjacent reason -> Remark -> fallback
    const feeReason = extractFeeReason(body);
    const contextHasBills = /(\bairtime\b|\bdata\b)/i.test(`${remarkText} ${descriptionText} ${feeReason}`);
    if (contextHasBills) {
        category = 'Bills';
    } else if (descriptionText) {
        category = categorize(descriptionText);
    } else if (feeReason) {
        category = categorize(feeReason);
    } else if (remarkText) {
        category = categorize(remarkText);
    } else {
        category = categorize(`${merchant} ${body}`);
    }

    // 5. Return the structured data
    if (transactionType && amount) {
        return {
            bank: "GT Bank",
            type: transactionType,
            amount: amount,
            merchant: merchant, 
            category: category
        };
    }
    
    return null;
 }

function parseMoniepoint(body) {
    /** Parses emails from Moniepoint (no-reply@moniepoint.com). */
    
    let transactionType = null;
    let amount = null;
    let category = null;
    let merchant = "Moniepoint Transaction"; // Default

    // For Credit
    const creditMatch = body.match(/Credit Amount:.*?([\d,]+\.\d{2})/i);
    if (creditMatch) {
        transactionType = "credit";
        amount = creditMatch[1];
    }

    // For Debit
    const debitMatch = body.match(/Debit Amount:.*?([\d,]+\.\d{2})/i);
    if (debitMatch) {
        transactionType = "debit";
        amount = debitMatch[1];
    }
    if (transactionType && amount) {
        // Try to capture something like "to <NAME>" or after a hyphen before amount
        const m = body.match(/to\s+([A-Za-z][A-Za-z0-9 .'&-]{2,})/i) || body.match(/-\s*([^\n]*?)\s*(?:Amount|Value\s*Date)/i);
        if (m) merchant = cleanMerchant(m[1]);

        // Extract Remarks and Description if present
        const remarkMatch = body.match(/Remarks?\s*:\s*(.*)/i);
        const remarkText = remarkMatch ? String(remarkMatch[1]).trim() : '';
        const descMatch2 = body.match(/Description\s*:\s*(.*)/i);
        const descriptionText2 = descMatch2 ? String(descMatch2[1]).trim() : '';

        const feeReason2 = extractFeeReason(body);
        const contextHasBills = /(\bairtime\b|\bdata\b)/i.test(`${remarkText} ${descriptionText2} ${feeReason2}`);
        if (contextHasBills) {
            category = 'Bills';
        } else if (descriptionText2) {
            category = categorize(descriptionText2);
        } else if (feeReason2) {
            category = categorize(feeReason2);
        } else if (remarkText) {
            category = categorize(remarkText);
        } else {
            category = categorize(`${merchant} ${body}`);
        }

        return {
            bank: "Moniepoint",
            type: transactionType,
            amount: amount,
            merchant: merchant,
            category: category
         };
     }
    return null;
 }

// async function parseBankEmail(sender, emailBody) {


//     const lowerBody = emailBody.toLowerCase();
//     if (!lowerBody.includes("debit") && !lowerBody.includes("credit") && !lowerBody.includes("transaction")) {
//         return null;
//     }

//     return await parseWithAI(emailBody, sender);
// }
function parseBankEmail(sender, emailBody) {
    /**
     * Main function to parse a bank transaction email.
     */
    const cleanSender = sender.toLowerCase().trim();
    
    // Note: Ensure these match the senders in your emailService.js
    if (cleanSender.includes("Gens@gtbank.com")) {
        return parseGtbank(emailBody);
    
    } else if (cleanSender.includes("no-reply@moniepoint.com")) {
        return parseMoniepoint(emailBody);
    
    } else {
        return null;
    }
}

// Export the main function
module.exports = { parseBankEmail };