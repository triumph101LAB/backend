const { Schema, model } = require("mongoose")
const {}

const userSchema = new Schema({
    email: {
        type: String,
        unique:[true,'User email already exists']
    }
})