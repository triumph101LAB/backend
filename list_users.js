const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/userModel');

dotenv.config({ path: './config.env' });

const DB = process.env.MONGODB_URI;

mongoose.connect(DB).then(() => {
    console.log('DB connection successful!');
    findUsers();
});

async function findUsers() {
    try {
        const users = await User.find().limit(5);
        console.log('Users:', users.map(u => ({ id: u._id, email: u.email, name: u.name })));
    } catch (err) {
        console.error(err);
    } finally {
        mongoose.disconnect();
    }
}
