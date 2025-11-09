const { Schema, model } = require("mongoose")
const va = require("validatorjs")

const userSchema = new Schema({
    email: {
        type: String,
        unique:[true,'User email already exists']
    }
})