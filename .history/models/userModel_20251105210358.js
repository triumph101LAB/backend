const { Schema, model } = require("mongoose")
const {} = require

const userSchema = new Schema({
    email: {
        type: String,
        unique:[true,'User email already exists']
    }
})