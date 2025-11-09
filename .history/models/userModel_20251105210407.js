const { Schema, model } = require("mongoose")
const { is\ } = require("validatorjs")

const userSchema = new Schema({
    email: {
        type: String,
        unique:[true,'User email already exists']
    }
})